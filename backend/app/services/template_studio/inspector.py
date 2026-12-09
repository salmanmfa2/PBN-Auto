"""OOXML security gate, split-run placeholder scanner, and structural validator."""

from collections import OrderedDict
import hashlib
from io import BytesIO
from pathlib import Path, PurePosixPath
import re
from typing import Iterator
from zipfile import BadZipFile, ZipFile

from lxml import etree
from pptx import Presentation
from pptx.exc import PackageNotFoundError
from pptx.shapes.base import BaseShape
from pptx.slide import Slide

from app.schemas.template_studio import (
    DetectedPlaceholderItem,
    PlaceholderKind,
    TemplateInspectionResponse,
    TemplateStructuralCheck,
    TemplateValidationStatus,
)
from app.services.template_studio.registry import (
    DocxTableRule,
    PptxSlideTableRule,
    TemplateSlotSpec,
    get_slot_spec,
)


MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024
MAX_ZIP_MEMBERS = 500
MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024
MAX_XML_PART_UNCOMPRESSED_BYTES = 10 * 1024 * 1024
MAX_COMPRESSION_RATIO = 100.0
COMPRESSION_RATIO_MIN_UNCOMPRESSED_BYTES = 1 * 1024 * 1024
_READ_CHUNK_SIZE = 64 * 1024
_ZIP_LOCAL_FILE_MAGIC = b"PK\x03\x04"

_W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
_A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
_RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships"

_W = f"{{{_W_NS}}}"
_A = f"{{{_A_NS}}}"
_W_NS_MAP = {"w": _W_NS}
_RELS_TAG = f"{{{_RELS_NS}}}Relationship"

_DISALLOWED_EXTERNAL_REL_KEYWORDS = (
    "attachedtemplate",
    "oleobject",
    "frame",
    "subdocument",
)
_WINDOWS_DRIVE_RE = re.compile(r"^[A-Za-z]:[\\/]")
# Kemenkeu e-Office / Nadine DOCX templates encode native field anchors as
# pseudo-hyperlinks such as http://KOPSURAT, http://PEJABAT/, or http://[@NomorND].
_NADINE_FIELD_HYPERLINK_RE = re.compile(
    r"^http://(?:\[@[A-Za-z0-9_]+\]|[A-Z][A-Z0-9_]{1,31})/?$"
)
_PROHIBITED_XML_DECLARATION_RE = re.compile(rb"<!\s*(?:doctype|entity)\b", re.IGNORECASE)
_DISALLOWED_MACRO_MARKERS = ("vbaproject.bin", "activex/", "oleobject")
_DISALLOWED_CONTENT_TYPE_MARKERS = ("macroenabled", "vbaproject", "activex")

_CURLY_TOKEN_RE = re.compile(r"\{\{[A-Za-z0-9_.-]+\}\}")
_BRACKET_SYSTEM_TOKEN_RE = re.compile(r"\[@[A-Za-z0-9_]+\]")
# Matches identifier-like parenthesized placeholders (e.g. (nomor_nd), (dt_employee.Unit Eselon II))
# while ignoring ordinary Indonesian prose parentheses such as (Daring), (PSL), or (1).
_PAREN_IDENTIFIER_TOKEN_RE = re.compile(
    r"\([A-Za-z][A-Za-z0-9]*(?:[_.][A-Za-z0-9_.\s-]+)\)"
)


class TemplateSecurityError(ValueError):
    """Raised when an uploaded OOXML file violates pre-parse security checks."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int = 422,
        code: str = "security_violation",
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code


def _hardened_xml_parser() -> etree.XMLParser:
    return etree.XMLParser(
        resolve_entities=False,
        no_network=True,
        dtd_validation=False,
        load_dtd=False,
        huge_tree=False,
    )


def _normalize_column_name(value: object) -> str:
    return "".join(character for character in str(value).casefold() if character.isalnum())


def _is_xml_or_rels_part(member_name: str) -> bool:
    lower = member_name.lower()
    return lower.endswith(".xml") or lower.endswith(".rels")


def _validate_zip_member_path(member_name: str) -> None:
    if (
        not member_name
        or "\x00" in member_name
        or member_name.startswith("/")
        or member_name.startswith("\\")
        or ":" in member_name
    ):
        raise TemplateSecurityError(
            f"Archive contains an unsafe member path: '{member_name}'.",
            status_code=422,
            code="zip_slip",
        )
    posix = PurePosixPath(member_name.replace("\\", "/"))
    if posix.is_absolute() or ".." in posix.parts:
        raise TemplateSecurityError(
            f"Archive contains a path traversal entry: '{member_name}'.",
            status_code=422,
            code="zip_slip",
        )


def _check_macro_or_activex_member(member_name: str) -> None:
    lower = member_name.replace("\\", "/").lower()
    for marker in _DISALLOWED_MACRO_MARKERS:
        if marker in lower:
            raise TemplateSecurityError(
                f"Macros, ActiveX controls, and embedded OLE objects are not allowed ('{member_name}').",
                status_code=422,
                code="macro_or_activex_prohibited",
            )


def _parse_xml_part(xml_bytes: bytes, part_name: str) -> etree._Element:
    if _PROHIBITED_XML_DECLARATION_RE.search(xml_bytes):
        raise TemplateSecurityError(
            f"XML part '{part_name}' contains prohibited DOCTYPE or ENTITY declarations.",
            status_code=422,
            code="xxe_or_dtd_prohibited",
        )
    try:
        root = etree.fromstring(xml_bytes, parser=_hardened_xml_parser())
    except etree.XMLSyntaxError as exc:
        raise TemplateSecurityError(
            f"XML part '{part_name}' is malformed or rejected by the hardened XML parser.",
            status_code=422,
            code="malformed_xml",
        ) from exc

    docinfo = root.getroottree().docinfo
    if docinfo is not None and docinfo.doctype:
        raise TemplateSecurityError(
            f"XML part '{part_name}' contains a prohibited DOCTYPE declaration.",
            status_code=422,
            code="xxe_or_dtd_prohibited",
        )
    return root


def _inspect_external_relationships(
    spec: TemplateSlotSpec,
    rels_parts: dict[str, etree._Element],
    warnings: list[str],
) -> None:
    for part_name, root in rels_parts.items():
        for relationship in root.findall(_RELS_TAG):
            target_mode = (relationship.get("TargetMode") or "").strip().casefold()
            if target_mode != "external":
                continue
            target = (relationship.get("Target") or "").strip()
            target_lower = target.casefold()
            rel_type = (relationship.get("Type") or "").strip().casefold()

            if (
                any(keyword in rel_type for keyword in _DISALLOWED_EXTERNAL_REL_KEYWORDS)
                or not rel_type.endswith("/hyperlink")
            ):
                raise TemplateSecurityError(
                    f"External relationship of prohibited type found in '{part_name}'.",
                    status_code=422,
                    code="disallowed_external_relationship",
                )
            if (
                target_lower.startswith("file:")
                or target.startswith("\\\\")
                or target.startswith("//")
                or _WINDOWS_DRIVE_RE.match(target)
            ):
                raise TemplateSecurityError(
                    f"External file or UNC relationship target is not allowed in '{part_name}'.",
                    status_code=422,
                    code="disallowed_external_target",
                )
            if spec.file_format == "docx" and _NADINE_FIELD_HYPERLINK_RE.fullmatch(target):
                continue
            if target_lower.startswith(("http://", "https://", "mailto:")):
                warnings.append(
                    f"External hyperlink found in '{part_name}': {target}"
                )
                continue
            raise TemplateSecurityError(
                f"Unsupported external relationship target '{target}' in '{part_name}'.",
                status_code=422,
                code="disallowed_external_target",
            )


def _run_security_gate(
    spec: TemplateSlotSpec,
    filename: str,
    content: bytes,
) -> tuple[dict[str, etree._Element], list[str]]:
    expected_ext = f".{spec.file_format}"
    actual_ext = Path(filename).suffix.lower()
    if actual_ext != expected_ext:
        raise TemplateSecurityError(
            f"Unsupported file extension '{actual_ext or '(none)'}'. "
            f"Slot '{spec.slot_key}' requires '{expected_ext}'.",
            status_code=415,
            code="unsupported_extension",
        )

    if not content:
        raise TemplateSecurityError(
            "Uploaded template file is empty.",
            status_code=422,
            code="empty_file",
        )
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise TemplateSecurityError(
            f"Uploaded template exceeds the maximum allowed size of "
            f"{MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB.",
            status_code=413,
            code="file_too_large",
        )
    if not content.startswith(_ZIP_LOCAL_FILE_MAGIC):
        raise TemplateSecurityError(
            "Uploaded file does not have a valid OOXML ZIP signature.",
            status_code=422,
            code="invalid_magic_bytes",
        )

    xml_roots: dict[str, etree._Element] = {}
    rels_roots: dict[str, etree._Element] = {}
    warnings: list[str] = []

    try:
        with ZipFile(BytesIO(content), "r") as archive:
            bad_member = archive.testzip()
            if bad_member is not None:
                raise TemplateSecurityError(
                    f"Uploaded OOXML archive is corrupted at entry '{bad_member}'.",
                    status_code=422,
                    code="corrupt_zip",
                )

            infos = archive.infolist()
            if len(infos) > MAX_ZIP_MEMBERS:
                raise TemplateSecurityError(
                    f"Uploaded OOXML archive exceeds the maximum member limit ({MAX_ZIP_MEMBERS}).",
                    status_code=422,
                    code="too_many_members",
                )

            declared_total_size = 0
            for info in infos:
                _validate_zip_member_path(info.filename)
                _check_macro_or_activex_member(info.filename)
                declared_total_size += max(info.file_size, 0)
                if declared_total_size > MAX_TOTAL_UNCOMPRESSED_BYTES:
                    raise TemplateSecurityError(
                        "Uploaded OOXML archive exceeds maximum uncompressed size limit (50 MB).",
                        status_code=422,
                        code="zip_bomb_total_size",
                    )
                if (
                    _is_xml_or_rels_part(info.filename)
                    and info.file_size > MAX_XML_PART_UNCOMPRESSED_BYTES
                ):
                    raise TemplateSecurityError(
                        f"XML part '{info.filename}' exceeds maximum uncompressed size limit (10 MB).",
                        status_code=422,
                        code="xml_part_too_large",
                    )
                if info.file_size > COMPRESSION_RATIO_MIN_UNCOMPRESSED_BYTES:
                    if (
                        info.compress_size <= 0
                        or (info.file_size / info.compress_size) > MAX_COMPRESSION_RATIO
                    ):
                        raise TemplateSecurityError(
                            f"Archive entry '{info.filename}' exceeds safe compression ratio.",
                            status_code=422,
                            code="zip_bomb_ratio",
                        )

            member_names = {info.filename for info in infos}
            required_manifest = {
                "[Content_Types].xml",
                "_rels/.rels",
                "word/document.xml"
                if spec.file_format == "docx"
                else "ppt/presentation.xml",
            }
            missing_manifest = sorted(required_manifest - member_names)
            if missing_manifest:
                raise TemplateSecurityError(
                    "Uploaded file is missing required OOXML manifest part(s): "
                    + ", ".join(missing_manifest)
                    + ".",
                    status_code=422,
                    code="missing_ooxml_manifest",
                )

            actual_total_bytes = 0
            raw_xml_parts: dict[str, bytes] = {}
            for info in infos:
                if info.is_dir():
                    continue
                is_xml = _is_xml_or_rels_part(info.filename)
                member_bytes = 0
                chunks: list[bytes] = []
                with archive.open(info, "r") as stream:
                    while True:
                        chunk = stream.read(_READ_CHUNK_SIZE)
                        if not chunk:
                            break
                        member_bytes += len(chunk)
                        actual_total_bytes += len(chunk)
                        if actual_total_bytes > MAX_TOTAL_UNCOMPRESSED_BYTES:
                            raise TemplateSecurityError(
                                "Uploaded OOXML archive exceeds maximum uncompressed size limit (50 MB).",
                                status_code=422,
                                code="zip_bomb_total_size",
                            )
                        if is_xml and member_bytes > MAX_XML_PART_UNCOMPRESSED_BYTES:
                            raise TemplateSecurityError(
                                f"XML part '{info.filename}' exceeds maximum uncompressed size limit (10 MB).",
                                status_code=422,
                                code="xml_part_too_large",
                            )
                        if member_bytes > COMPRESSION_RATIO_MIN_UNCOMPRESSED_BYTES:
                            if (
                                info.compress_size <= 0
                                or (member_bytes / info.compress_size)
                                > MAX_COMPRESSION_RATIO
                            ):
                                raise TemplateSecurityError(
                                    f"Archive entry '{info.filename}' exceeds safe compression ratio.",
                                    status_code=422,
                                    code="zip_bomb_ratio",
                                )
                        if is_xml:
                            chunks.append(chunk)
                if is_xml:
                    raw_xml_parts[info.filename] = b"".join(chunks)
    except BadZipFile as exc:
        raise TemplateSecurityError(
            "Uploaded file is not a valid ZIP/OOXML package.",
            status_code=422,
            code="invalid_zip",
        ) from exc

    content_types_raw = raw_xml_parts["[Content_Types].xml"].decode(
        "utf-8", errors="ignore"
    ).lower()
    if any(marker in content_types_raw for marker in _DISALLOWED_CONTENT_TYPE_MARKERS):
        raise TemplateSecurityError(
            "Macro-enabled or ActiveX OOXML content types are prohibited.",
            status_code=422,
            code="macro_or_activex_prohibited",
        )

    for part_name, raw_bytes in raw_xml_parts.items():
        root = _parse_xml_part(raw_bytes, part_name)
        xml_roots[part_name] = root
        if part_name.lower().endswith(".rels"):
            rels_roots[part_name] = root

    _inspect_external_relationships(spec, rels_roots, warnings)
    return xml_roots, warnings


def _extract_docx_paragraph_text(paragraph: etree._Element) -> str:
    """Reconstruct paragraph text across split w:r/w:t runs without double-counting nested w:p."""
    fragments: list[str] = []

    def _walk(element: etree._Element) -> None:
        for child in element:
            tag = child.tag
            if tag == f"{_W}p":
                continue
            if tag == f"{_W}t":
                if child.text:
                    fragments.append(child.text)
            elif tag == f"{_W}tab":
                fragments.append("\t")
            elif tag in {f"{_W}br", f"{_W}cr"}:
                fragments.append("\n")
            else:
                _walk(child)

    _walk(paragraph)
    return "".join(fragments)


def _docx_paragraph_location(part_name: str, paragraph: etree._Element) -> str:
    lower = part_name.lower()
    if lower.startswith("word/header"):
        return "header"
    if lower.startswith("word/footer"):
        return "footer"
    if lower == "word/footnotes.xml":
        return "footnote"
    if lower == "word/endnotes.xml":
        return "endnote"
    parent = paragraph.getparent()
    while parent is not None:
        if parent.tag == f"{_W}txbxContent":
            return "text_box"
        if parent.tag == f"{_W}tbl":
            return "body_table"
        parent = parent.getparent()
    return "body"


def _record_tokens_from_text(
    text: str,
    location: str,
    spec: TemplateSlotSpec,
    token_stats: OrderedDict[str, tuple[PlaceholderKind, list[str], int]],
) -> None:
    if not text:
        return

    known_tokens: list[tuple[str, PlaceholderKind]] = [
        *((token, "required") for token in spec.required_placeholders),
        *((token, "optional") for token in spec.optional_placeholders),
        *((token, "preserved_system") for token in spec.preserved_system_tokens),
    ]
    known_set = {token for token, _ in known_tokens}

    def _add(token: str, kind: PlaceholderKind, occurrences: int) -> None:
        if occurrences <= 0:
            return
        if token in token_stats:
            existing_kind, locations, existing_count = token_stats[token]
            if location not in locations:
                locations.append(location)
            token_stats[token] = (existing_kind, locations, existing_count + occurrences)
        else:
            token_stats[token] = (kind, [location], occurrences)

    for token, kind in known_tokens:
        occurrences = text.count(token)
        if occurrences:
            _add(token, kind, occurrences)

    for pattern in (_CURLY_TOKEN_RE, _BRACKET_SYSTEM_TOKEN_RE, _PAREN_IDENTIFIER_TOKEN_RE):
        for match in pattern.finditer(text):
            candidate = match.group(0)
            if candidate in known_set:
                continue
            _add(candidate, "unknown", 1)


def _docx_cell_text(cell: etree._Element) -> str:
    return "".join(node.text or "" for node in cell.findall(".//w:t", _W_NS_MAP)).strip()


def _validate_docx_roster_table(
    document_root: etree._Element,
    rule: DocxTableRule,
    structural_checks: list[TemplateStructuralCheck],
    errors: list[str],
) -> None:
    # Matches pelantikan_agenda.documents._find_roster_table() exactly:
    # locates the first table whose header starts with ["no", "namanip", "jabatansaatini"].
    matched_table: etree._Element | None = None
    matched_header: list[str] = []
    matched_rows: list[etree._Element] = []

    for table in document_root.findall(".//w:tbl", _W_NS_MAP):
        rows = table.findall("./w:tr", _W_NS_MAP)
        if not rows:
            continue
        header = [
            _normalize_column_name(_docx_cell_text(cell))
            for cell in rows[0].findall("./w:tc", _W_NS_MAP)
        ]
        if len(header) >= 3 and header[:3] == ["no", "namanip", "jabatansaatini"]:
            matched_table = table
            matched_header = header
            matched_rows = rows
            break

    expected_display = ", ".join(rule.display_headers)
    if matched_table is None:
        message = (
            f"Missing required employee roster table with headers [{expected_display}]."
        )
        structural_checks.append(
            TemplateStructuralCheck(code="roster_table", passed=False, message=message)
        )
        errors.append(message)
        return

    if (
        len(matched_header) < rule.min_columns
        or matched_header[: len(rule.required_headers)] != list(rule.required_headers)
    ):
        message = (
            f"Employee roster table headers must start with [{expected_display}] "
            f"(found {len(matched_header)} column(s))."
        )
        structural_checks.append(
            TemplateStructuralCheck(code="roster_table", passed=False, message=message)
        )
        errors.append(message)
        return

    if len(matched_rows) < rule.min_rows:
        message = (
            f"Employee roster table must have at least {rule.min_rows} rows "
            f"(1 header row and at least 1 data row); found {len(matched_rows)}."
        )
        structural_checks.append(
            TemplateStructuralCheck(code="roster_table", passed=False, message=message)
        )
        errors.append(message)
        return

    invalid_data_row = next(
        (
            index
            for index, row in enumerate(matched_rows[1:], start=2)
            if len(row.findall("./w:tc", _W_NS_MAP)) < rule.min_columns
        ),
        None,
    )
    if invalid_data_row is not None:
        message = (
            f"Employee roster table data row {invalid_data_row} has fewer than "
            f"{rule.min_columns} columns."
        )
        structural_checks.append(
            TemplateStructuralCheck(code="roster_table", passed=False, message=message)
        )
        errors.append(message)
        return

    structural_checks.append(
        TemplateStructuralCheck(
            code="roster_table",
            passed=True,
            message=(
                f"Found employee roster table "
                f"({len(matched_header)} columns, {len(matched_rows)} rows)."
            ),
        )
    )


def _inspect_docx(
    spec: TemplateSlotSpec,
    xml_roots: dict[str, etree._Element],
    token_stats: OrderedDict[str, tuple[PlaceholderKind, list[str], int]],
    structural_checks: list[TemplateStructuralCheck],
    warnings: list[str],
    errors: list[str],
) -> tuple[list[str], list[str]]:
    document_root = xml_roots["word/document.xml"]
    doc_body_tokens_present: set[str] = set()

    docx_part_names = [
        name
        for name in sorted(xml_roots)
        if name == "word/document.xml"
        or re.fullmatch(r"word/(?:header|footer)\d*\.xml", name, re.IGNORECASE)
        or name.lower() in {"word/footnotes.xml", "word/endnotes.xml"}
    ]

    for part_name in docx_part_names:
        root = xml_roots[part_name]
        for paragraph in root.findall(".//w:p", _W_NS_MAP):
            text = _extract_docx_paragraph_text(paragraph)
            location = _docx_paragraph_location(part_name, paragraph)
            _record_tokens_from_text(text, location, spec, token_stats)
            if part_name == "word/document.xml":
                for token in spec.required_placeholders + spec.optional_placeholders:
                    if token in text:
                        doc_body_tokens_present.add(token)

    missing_required = [
        token
        for token in spec.required_placeholders
        if token not in doc_body_tokens_present
    ]
    missing_optional = [
        token
        for token in spec.optional_placeholders
        if token not in doc_body_tokens_present
    ]

    for token in missing_required:
        errors.append(
            f"Missing required placeholder '{token}' in word/document.xml."
        )

    if spec.required_placeholders:
        if missing_required:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="required_placeholders",
                    passed=False,
                    message=(
                        f"Missing {len(missing_required)} required placeholder(s): "
                        + ", ".join(missing_required)
                    ),
                )
            )
        else:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="required_placeholders",
                    passed=True,
                    message=(
                        f"All {len(spec.required_placeholders)} required placeholder(s) "
                        "found in word/document.xml."
                    ),
                )
            )

    if spec.optional_placeholders:
        if missing_optional:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="optional_placeholders",
                    passed=True,
                    message=(
                        "Optional placeholder(s) not used in word/document.xml (informational): "
                        + ", ".join(missing_optional)
                    ),
                )
            )
        else:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="optional_placeholders",
                    passed=True,
                    message=(
                        f"All {len(spec.optional_placeholders)} optional placeholder(s) "
                        "found in word/document.xml."
                    ),
                )
            )

    if spec.docx_table_rule is not None:
        _validate_docx_roster_table(
            document_root,
            spec.docx_table_rule,
            structural_checks,
            errors,
        )

    return missing_required, missing_optional


def _iter_candidate_profile_shapes(slide: Slide) -> Iterator[BaseShape]:
    """Match candidate_preparation_service._iter_slide_shapes() (top-level + 1-level groups)."""
    for shape in slide.shapes:
        yield shape
        if getattr(shape, "shapes", None) is not None:
            yield from shape.shapes


def _iter_deep_nested_group_shapes(slide: Slide) -> Iterator[BaseShape]:
    """Yield shapes nested 2+ group levels deep (not reachable by candidate export)."""

    def _recurse(shapes, depth: int) -> Iterator[BaseShape]:
        for shape in shapes:
            if depth >= 2:
                yield shape
            children = getattr(shape, "shapes", None)
            if children is not None:
                yield from _recurse(children, depth + 1)

    yield from _recurse(slide.shapes, 0)


def _iter_all_pptx_shapes_recursive(shapes) -> Iterator[BaseShape]:
    for shape in shapes:
        yield shape
        children = getattr(shape, "shapes", None)
        if children is not None:
            yield from _iter_all_pptx_shapes_recursive(children)


def _extract_pptx_paragraph_text(paragraph) -> str:
    fragments: list[str] = []
    for child in paragraph._p:
        tag = child.tag
        if tag in {f"{_A}r", f"{_A}fld"}:
            t_node = child.find(f"{_A}t")
            if t_node is not None and t_node.text:
                fragments.append(t_node.text)
        elif tag == f"{_A}br":
            fragments.append("\n")
    return "".join(fragments)


def _scan_pptx_tokens(
    presentation: Presentation,
    spec: TemplateSlotSpec,
    token_stats: OrderedDict[str, tuple[PlaceholderKind, list[str], int]],
) -> set[str]:
    found_tokens: set[str] = set()
    for slide_index, slide in enumerate(presentation.slides, start=1):
        for shape in _iter_all_pptx_shapes_recursive(slide.shapes):
            if shape.has_text_frame:
                location = f"slide_{slide_index}"
                for paragraph in shape.text_frame.paragraphs:
                    text = _extract_pptx_paragraph_text(paragraph)
                    _record_tokens_from_text(text, location, spec, token_stats)
                    for token in spec.required_placeholders + spec.optional_placeholders:
                        if token in text:
                            found_tokens.add(token)
            if shape.has_table:
                location = f"slide_{slide_index}_table"
                for row in shape.table.rows:
                    for cell in row.cells:
                        for paragraph in cell.text_frame.paragraphs:
                            text = _extract_pptx_paragraph_text(paragraph)
                            _record_tokens_from_text(text, location, spec, token_stats)
                            for token in (
                                spec.required_placeholders + spec.optional_placeholders
                            ):
                                if token in text:
                                    found_tokens.add(token)
    return found_tokens


def _validate_pptx_slide_table(
    slide: Slide,
    rule: PptxSlideTableRule,
    structural_checks: list[TemplateStructuralCheck],
    warnings: list[str],
    errors: list[str],
) -> None:
    slide_label = (
        f"Slide {rule.slide_index + 1} ({rule.label})"
        if rule.label
        else f"Slide {rule.slide_index + 1}"
    )
    check_code = f"slide_{rule.slide_index + 1}_table"

    # Matches powerpoint_service._get_profile_table(): top-level slide.shapes only.
    tables = [shape.table for shape in slide.shapes if shape.has_table]
    if len(tables) != 1:
        message = (
            f"{slide_label} must contain exactly 1 table shape (found {len(tables)})."
        )
        structural_checks.append(
            TemplateStructuralCheck(code=check_code, passed=False, message=message)
        )
        errors.append(message)
        return

    table = tables[0]
    col_count = len(table.columns)
    row_count = len(table.rows)
    table_errors: list[str] = []

    if col_count != rule.expected_columns:
        table_errors.append(
            f"{slide_label} table must have exactly {rule.expected_columns} columns "
            f"(found {col_count})."
        )

    if rule.exact_rows is not None:
        if row_count != rule.exact_rows:
            data_rows = rule.exact_rows - rule.header_rows
            table_errors.append(
                f"{slide_label} table must have exactly {rule.exact_rows} rows "
                f"({rule.header_rows} header + {data_rows} data rows); found {row_count}."
            )
    elif row_count < rule.min_rows:
        table_errors.append(
            f"{slide_label} table must have at least {rule.min_rows} rows "
            f"({rule.header_rows} header + at least 1 data row); found {row_count}."
        )

    if table_errors:
        structural_checks.append(
            TemplateStructuralCheck(
                code=check_code,
                passed=False,
                message=" ".join(table_errors),
            )
        )
        errors.extend(table_errors)
    else:
        data_row_count = row_count - rule.header_rows
        structural_checks.append(
            TemplateStructuralCheck(
                code=check_code,
                passed=True,
                message=(
                    f"{slide_label} table valid ({col_count} columns, "
                    f"{row_count} rows = {rule.header_rows} header + {data_row_count} data)."
                ),
            )
        )
        if rule.recommended_rows is not None and row_count != rule.recommended_rows:
            recommended_data = rule.recommended_rows - rule.header_rows
            warnings.append(
                f"{slide_label} table has {row_count} rows ({data_row_count} data rows); "
                f"recommended {rule.recommended_rows} rows ({recommended_data} data rows) "
                "for this slot."
            )

    if rule.slide_number_token is not None:
        # Matches powerpoint_service._set_slide_number(): top-level slide.shapes only.
        has_page_shape = any(
            shape.has_text_frame and shape.text.strip() == rule.slide_number_token
            for shape in slide.shapes
        )
        if not has_page_shape:
            warnings.append(
                f"{slide_label} is missing an optional slide-number text shape "
                f"containing '{rule.slide_number_token}'."
            )


def _validate_pptx_required_shapes(
    slide: Slide,
    spec: TemplateSlotSpec,
    structural_checks: list[TemplateStructuralCheck],
    errors: list[str],
) -> list[int]:
    # Resolve shapes using the exact same 1-level group traversal and first-match
    # semantics as candidate_preparation_service._get_shape().
    reachable_shapes: dict[int, BaseShape] = {}
    for shape in _iter_candidate_profile_shapes(slide):
        if shape.shape_id not in reachable_shapes:
            reachable_shapes[shape.shape_id] = shape

    deeply_nested_ids = {
        shape.shape_id for shape in _iter_deep_nested_group_shapes(slide)
    }

    missing_shape_ids: list[int] = []
    non_text_shape_ids: list[int] = []
    for shape_id in spec.required_shape_ids:
        shape = reachable_shapes.get(shape_id)
        if shape is None:
            missing_shape_ids.append(shape_id)
            if shape_id in deeply_nested_ids:
                errors.append(
                    f"Required shape ID {shape_id} is nested inside multiple group layers; "
                    "candidate profile export only inspects top-level shapes and 1-level groups."
                )
            else:
                errors.append(
                    f"PowerPoint template is missing expected shape ID {shape_id}."
                )
        elif not shape.has_text_frame:
            non_text_shape_ids.append(shape_id)
            errors.append(
                f"PowerPoint template shape ID {shape_id} has no text frame."
            )

    if missing_shape_ids or non_text_shape_ids:
        parts: list[str] = []
        if missing_shape_ids:
            parts.append(f"missing shape IDs {missing_shape_ids}")
        if non_text_shape_ids:
            parts.append(f"non-text shapes {non_text_shape_ids}")
        structural_checks.append(
            TemplateStructuralCheck(
                code="required_shapes",
                passed=False,
                message="Shape binding check failed: " + "; ".join(parts) + ".",
            )
        )
    else:
        structural_checks.append(
            TemplateStructuralCheck(
                code="required_shapes",
                passed=True,
                message=(
                    f"All {len(spec.required_shape_ids)} required text shape IDs "
                    "found and reachable by exporter."
                ),
            )
        )

    if spec.rich_text_shape_ids:
        fallback_ids: list[int] = []
        for shape_id in spec.rich_text_shape_ids:
            shape = reachable_shapes.get(shape_id)
            if shape is None or not shape.has_text_frame:
                continue
            paragraphs = shape.text_frame.paragraphs
            if not (
                len(paragraphs) >= 2
                and len(paragraphs[0].runs) >= 2
                and len(paragraphs[1].runs) >= 2
            ):
                fallback_ids.append(shape_id)
        if fallback_ids:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="rich_text_formatting",
                    passed=True,
                    message=(
                        f"Shape ID(s) {fallback_ids} do not have 2 paragraphs with 2 runs each; "
                        "exporter will use plain 2-line text fallback (informational)."
                    ),
                )
            )
        else:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="rich_text_formatting",
                    passed=True,
                    message=(
                        f"Rich text split-run styling preserved on shape ID(s) "
                        f"{list(spec.rich_text_shape_ids)}."
                    ),
                )
            )

    return missing_shape_ids


def _inspect_pptx(
    spec: TemplateSlotSpec,
    content: bytes,
    token_stats: OrderedDict[str, tuple[PlaceholderKind, list[str], int]],
    structural_checks: list[TemplateStructuralCheck],
    warnings: list[str],
    errors: list[str],
) -> tuple[list[str], list[str], list[int]]:
    try:
        presentation = Presentation(BytesIO(content))
    except (PackageNotFoundError, BadZipFile, ValueError, KeyError) as exc:
        raise TemplateSecurityError(
            "Uploaded PowerPoint file could not be opened as a valid presentation.",
            status_code=422,
            code="invalid_pptx",
        ) from exc

    slide_count = len(presentation.slides)
    if spec.expected_slide_count is not None:
        if slide_count != spec.expected_slide_count:
            message = (
                f"Template must contain exactly {spec.expected_slide_count} starter "
                f"slide(s); found {slide_count}."
            )
            structural_checks.append(
                TemplateStructuralCheck(
                    code="slide_count",
                    passed=False,
                    message=message,
                )
            )
            errors.append(message)
        else:
            structural_checks.append(
                TemplateStructuralCheck(
                    code="slide_count",
                    passed=True,
                    message=f"Found expected {slide_count} starter slide(s).",
                )
            )

    found_tokens = _scan_pptx_tokens(presentation, spec, token_stats)
    missing_required = [
        token for token in spec.required_placeholders if token not in found_tokens
    ]
    missing_optional = [
        token for token in spec.optional_placeholders if token not in found_tokens
    ]
    for token in missing_required:
        errors.append(f"Missing required placeholder '{token}' in presentation.")

    for rule in spec.slide_table_rules:
        if rule.slide_index < slide_count:
            _validate_pptx_slide_table(
                presentation.slides[rule.slide_index],
                rule,
                structural_checks,
                warnings,
                errors,
            )

    missing_shape_ids: list[int] = []
    if spec.required_shape_ids and slide_count >= 1:
        missing_shape_ids = _validate_pptx_required_shapes(
            presentation.slides[0],
            spec,
            structural_checks,
            errors,
        )
    elif spec.required_shape_ids:
        missing_shape_ids = list(spec.required_shape_ids)

    return missing_required, missing_optional, missing_shape_ids


def inspect_template_bytes(
    slot_key: str,
    filename: str,
    content: bytes,
) -> TemplateInspectionResponse:
    """Validate security, placeholders, and structure for an uploaded template."""
    spec = get_slot_spec(slot_key)
    xml_roots, warnings = _run_security_gate(spec, filename, content)

    token_stats: OrderedDict[str, tuple[PlaceholderKind, list[str], int]] = OrderedDict()
    structural_checks: list[TemplateStructuralCheck] = []
    errors: list[str] = []
    missing_required_shape_ids: list[int] = []

    if spec.file_format == "docx":
        missing_required, missing_optional = _inspect_docx(
            spec,
            xml_roots,
            token_stats,
            structural_checks,
            warnings,
            errors,
        )
    else:
        missing_required, missing_optional, missing_required_shape_ids = _inspect_pptx(
            spec,
            content,
            token_stats,
            structural_checks,
            warnings,
            errors,
        )

    detected_placeholders = [
        DetectedPlaceholderItem(
            token=token,
            kind=kind,
            locations=locations,
            count=count,
        )
        for token, (kind, locations, count) in token_stats.items()
    ]

    if errors:
        validation_status: TemplateValidationStatus = "invalid"
        can_activate = False
    elif warnings:
        validation_status = "warning"
        can_activate = True
    else:
        validation_status = "valid"
        can_activate = True

    return TemplateInspectionResponse(
        slot_key=spec.slot_key,
        original_filename=Path(filename).name,
        file_format=spec.file_format,
        file_size_bytes=len(content),
        sha256=hashlib.sha256(content).hexdigest(),
        validation_status=validation_status,
        can_activate=can_activate,
        detected_placeholders=detected_placeholders,
        missing_required_placeholders=missing_required,
        missing_optional_placeholders=missing_optional,
        missing_required_shape_ids=missing_required_shape_ids,
        structural_checks=structural_checks,
        warnings=warnings,
        errors=errors,
    )


def inspect_template_file(slot_key: str, file_path: Path) -> TemplateInspectionResponse:
    """Read a template file from disk and inspect it against its slot contract."""
    return inspect_template_bytes(slot_key, file_path.name, file_path.read_bytes())
