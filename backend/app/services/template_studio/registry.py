"""Authoritative registry of all Template Studio slots and structural contracts."""

from dataclasses import dataclass
from pathlib import Path

from app.schemas.template_studio import (
    TemplateFormat,
    TemplateSlotContract,
    TemplateSlotKey,
)


BACKEND_DIR = Path(__file__).resolve().parents[3]
BUNDLED_TEMPLATES_ROOT = (BACKEND_DIR / "templates").resolve()


@dataclass(frozen=True)
class PptxSlideTableRule:
    slide_index: int
    expected_columns: int
    header_rows: int
    min_rows: int
    exact_rows: int | None = None
    recommended_rows: int | None = None
    label: str | None = None
    slide_number_token: str | None = None


@dataclass(frozen=True)
class DocxTableRule:
    required_headers: tuple[str, ...]
    min_columns: int
    min_rows: int
    display_headers: tuple[str, ...]


@dataclass(frozen=True)
class TemplateSlotSpec:
    slot_key: TemplateSlotKey
    display_name: str
    module: str
    file_format: TemplateFormat
    default_rel_path: str
    expected_slide_count: int | None = None
    slide_table_rules: tuple[PptxSlideTableRule, ...] = ()
    required_shape_ids: tuple[int, ...] = ()
    rich_text_shape_ids: tuple[int, ...] = ()
    required_placeholders: tuple[str, ...] = ()
    optional_placeholders: tuple[str, ...] = ()
    preserved_system_tokens: tuple[str, ...] = ()
    docx_table_rule: DocxTableRule | None = None
    table_rules: tuple[str, ...] = ()
    authoring_notes: str | None = None

    @property
    def default_filename(self) -> str:
        return Path(self.default_rel_path).name

    @property
    def bundled_default_path(self) -> Path:
        return (BUNDLED_TEMPLATES_ROOT / self.default_rel_path).resolve()

    def to_contract_schema(self) -> TemplateSlotContract:
        return TemplateSlotContract(
            required_placeholders=list(self.required_placeholders),
            optional_placeholders=list(self.optional_placeholders),
            preserved_system_tokens=list(self.preserved_system_tokens),
            required_shape_ids=list(self.required_shape_ids),
            table_rules=list(self.table_rules),
            authoring_notes=self.authoring_notes,
        )


_SLOT_SPECS: tuple[TemplateSlotSpec, ...] = (
    TemplateSlotSpec(
        slot_key="sitasi_es3_standard",
        display_name="Sitasi Eselon III (Standar)",
        module="PBN Cleaner / Sitasi",
        file_format="pptx",
        default_rel_path="template.pptx",
        expected_slide_count=1,
        slide_table_rules=(
            PptxSlideTableRule(
                slide_index=0,
                expected_columns=10,
                header_rows=3,
                min_rows=4,
                slide_number_token="1",
            ),
        ),
        table_rules=(
            "1 slide starter dengan 1 tabel (10 kolom, 3 baris header, minimal 1 baris data)",
        ),
    ),
    TemplateSlotSpec(
        slot_key="sitasi_es3_three_row",
        display_name="Sitasi Eselon III (3 Baris)",
        module="PBN Cleaner / Sitasi",
        file_format="pptx",
        default_rel_path="template_3 Row.pptx",
        expected_slide_count=1,
        slide_table_rules=(
            PptxSlideTableRule(
                slide_index=0,
                expected_columns=10,
                header_rows=3,
                min_rows=4,
                recommended_rows=6,
                slide_number_token="1",
            ),
        ),
        table_rules=(
            "1 slide starter dengan 1 tabel (10 kolom, 3 baris header, direkomendasikan 3 baris data / total 6 baris)",
        ),
    ),
    TemplateSlotSpec(
        slot_key="sitasi_es4",
        display_name="Sitasi Eselon IV",
        module="PBN Cleaner / Sitasi",
        file_format="pptx",
        default_rel_path="template_es4.pptx",
        expected_slide_count=1,
        slide_table_rules=(
            PptxSlideTableRule(
                slide_index=0,
                expected_columns=8,
                header_rows=1,
                min_rows=2,
                slide_number_token="1",
            ),
        ),
        table_rules=(
            "1 slide starter dengan 1 tabel (8 kolom, 1 baris header, minimal 1 baris data)",
        ),
    ),
    TemplateSlotSpec(
        slot_key="baperjakat_combined",
        display_name="Baperjakat Gabungan (Mutasi & Promosi)",
        module="PBN Cleaner / Baperjakat",
        file_format="pptx",
        default_rel_path="combined_tempalate.pptx",
        expected_slide_count=2,
        slide_table_rules=(
            PptxSlideTableRule(
                slide_index=0,
                label="Mutasi",
                expected_columns=10,
                header_rows=3,
                min_rows=7,
                exact_rows=7,
                slide_number_token="1",
            ),
            PptxSlideTableRule(
                slide_index=1,
                label="Promosi",
                expected_columns=10,
                header_rows=3,
                min_rows=6,
                exact_rows=6,
                slide_number_token="2",
            ),
        ),
        table_rules=(
            "Slide 1 (Mutasi): 1 tabel (10 kolom, tepat 7 baris = 3 baris header + 4 baris data)",
            "Slide 2 (Promosi): 1 tabel (10 kolom, tepat 6 baris = 3 baris header + 3 baris data)",
        ),
    ),
    TemplateSlotSpec(
        slot_key="candidate_profile_single",
        display_name="Profil Kandidat (Tunggal)",
        module="Candidate Preparation",
        file_format="pptx",
        default_rel_path="profile/profile_template_single.pptx",
        expected_slide_count=1,
        required_shape_ids=(8, 11, 12, 13, 17, 20, 22),
        authoring_notes=(
            "Edit existing shapes in-place (move, resize, recolor, or change font). "
            "Do not delete and recreate text boxes, as doing so assigns new OOXML shape_id values."
        ),
    ),
    TemplateSlotSpec(
        slot_key="candidate_profile_batch",
        display_name="Profil Kandidat (Batch 2 Kartu)",
        module="Candidate Preparation",
        file_format="pptx",
        default_rel_path="profile/profile_template_batch.pptx",
        expected_slide_count=1,
        required_shape_ids=(
            8,
            39,
            40,
            41,
            44,
            48,
            73,
            79,
            80,
            82,
            83,
            84,
            88,
            89,
            93,
            98,
            99,
        ),
        rich_text_shape_ids=(48, 89),
        authoring_notes=(
            "Edit existing shapes in-place (move, resize, recolor, or change font). "
            "Shapes 48 and 89 preserve inline bold/regular split styling when containing "
            "at least 2 paragraphs with at least 2 runs each."
        ),
    ),
    TemplateSlotSpec(
        slot_key="pelantikan_nd_daring",
        display_name="ND Undangan Pelantikan (Daring)",
        module="Agenda Pelantikan",
        file_format="docx",
        default_rel_path="undangan_pelantikan/template_pelantikan_daring.docx",
        required_placeholders=(
            "(dt_employee.Unit Eselon II)",
            "(nomor_nd)",
            "(tanggal_nd)",
            "(hari)",
            "(tanggal)",
            "(time)",
            "(dresscode)",
        ),
        optional_placeholders=("(level_jabatan)",),
        preserved_system_tokens=("[@NomorND]", "[@TanggalND]"),
        docx_table_rule=DocxTableRule(
            required_headers=("no", "namanip", "jabatansaatini"),
            min_columns=3,
            min_rows=2,
            display_headers=("No", "Nama/NIP", "Jabatan Saat Ini"),
        ),
        table_rules=(
            "1 tabel daftar pegawai dengan header ['No', 'Nama/NIP', 'Jabatan Saat Ini'] dan minimal 1 baris data",
        ),
    ),
    TemplateSlotSpec(
        slot_key="pelantikan_nd_luring",
        display_name="ND Undangan Pelantikan (Luring)",
        module="Agenda Pelantikan",
        file_format="docx",
        default_rel_path="undangan_pelantikan/template_pelantikan_luring.docx",
        required_placeholders=(
            "(dt_employee.Unit Eselon II)",
            "(nomor_nd)",
            "(tanggal_nd)",
            "(hari)",
            "(tanggal)",
            "(time)",
            "(dresscode)",
        ),
        optional_placeholders=("(level_jabatan)",),
        preserved_system_tokens=("[@NomorND]", "[@TanggalND]"),
        docx_table_rule=DocxTableRule(
            required_headers=("no", "namanip", "jabatansaatini"),
            min_columns=3,
            min_rows=2,
            display_headers=("No", "Nama/NIP", "Jabatan Saat Ini"),
        ),
        table_rules=(
            "1 tabel daftar pegawai dengan header ['No', 'Nama/NIP', 'Jabatan Saat Ini'] dan minimal 1 baris data",
        ),
    ),
    TemplateSlotSpec(
        slot_key="pelantikan_lampiran_pengantar",
        display_name="Lampiran Pengantar Pelantikan",
        module="Agenda Pelantikan",
        file_format="docx",
        default_rel_path="undangan_pelantikan/template_lampiran_pengantar.docx",
        preserved_system_tokens=("[@NomorND]", "[@TanggalND]"),
        docx_table_rule=DocxTableRule(
            required_headers=("no", "namanip", "jabatansaatini", "keterangan"),
            min_columns=4,
            min_rows=2,
            display_headers=("No", "Nama/NIP", "Jabatan Saat Ini", "Keterangan"),
        ),
        table_rules=(
            "1 tabel daftar pegawai dengan header ['No', 'Nama/NIP', 'Jabatan Saat Ini', 'Keterangan'] dan minimal 1 baris data",
        ),
    ),
)

TEMPLATE_SLOT_REGISTRY: dict[str, TemplateSlotSpec] = {
    spec.slot_key: spec for spec in _SLOT_SPECS
}


def get_slot_spec(slot_key: str) -> TemplateSlotSpec:
    spec = TEMPLATE_SLOT_REGISTRY.get(slot_key)
    if spec is None:
        raise KeyError(f"Unknown template slot: '{slot_key}'.")
    return spec


def list_slot_specs() -> list[TemplateSlotSpec]:
    return list(_SLOT_SPECS)


def slot_contract_to_schema(spec: TemplateSlotSpec) -> TemplateSlotContract:
    return spec.to_contract_schema()
