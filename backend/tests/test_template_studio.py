import os
import unittest
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch
from zipfile import ZIP_DEFLATED, ZipFile

from fastapi.testclient import TestClient
from pptx import Presentation
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.auth import get_current_user, get_optional_current_user
from app.history_db import Base, get_history_db
from app.models.auth import User
from app.models.menu_access import MenuAccessPolicy
from app.models.template_version import TemplateVersion, TemplateVersionAuditLog
from app.services.template_studio import (
    TemplateSecurityError,
    activate_template_version,
    inspect_template_bytes,
    resolve_template,
    reset_slot_to_default,
    soft_delete_template_version,
    upload_template_version,
)
from main import app


def _create_docx_bytes(*, split_placeholder: bool = True, include_required: bool = True) -> bytes:
    required = [
        "(dt_employee.Unit Eselon II)",
        "(nomor_nd)",
        "(tanggal_nd)",
        "(hari)",
        "(tanggal)",
        "(time)",
        "(dresscode)",
    ]
    runs = []
    if split_placeholder:
        runs.append(
            "<w:r><w:t>(dt_employee.</w:t></w:r>"
            "<w:r><w:t xml:space=\"preserve\">Unit </w:t></w:r>"
            "<w:r><w:t>Eselon II)</w:t></w:r>"
        )
    else:
        runs.append(f"<w:r><w:t>{required[0]}</w:t></w:r>")

    for token in required[1:] if include_required else []:
        runs.append(f"<w:r><w:t>{token}</w:t></w:r>")

    paragraphs = "".join(
        f"<w:p>{run}</w:p>"
        for run in runs
    )
    table = """
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>No</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Nama/NIP</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Jabatan Saat Ini</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>197001011990031001</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Pejabat Contoh</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    """
    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{paragraphs}{table}<w:sectPr/></w:body></w:document>"
    )
    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>'
    )

    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", content_types)
        archive.writestr("_rels/.rels", rels)
        archive.writestr("word/document.xml", document_xml)
    return output.getvalue()


def _create_pptx_bytes(*, split_placeholder: bool = True, include_table: bool = True) -> bytes:
    presentation = Presentation()
    slide_layout = presentation.slide_layouts[6]
    slide = presentation.slides.add_slide(slide_layout)

    textbox = slide.shapes.add_textbox(Inches(1), Inches(1), Inches(5), Inches(1))
    paragraph = textbox.text_frame.paragraphs[0]
    paragraph.alignment = PP_ALIGN.LEFT
    if split_placeholder:
        first = paragraph.add_run()
        first.text = "(dt_employee."
        second = paragraph.add_run()
        second.text = "Unit "
        third = paragraph.add_run()
        third.text = "Eselon II)"
        for run in (first, second, third):
            run.font.size = Pt(18)
    else:
        paragraph.text = "Template tanpa placeholder"

    if include_table:
        table_shape = slide.shapes.add_table(
            4,
            10,
            Inches(0.5),
            Inches(2),
            Inches(9),
            Inches(3),
        )
        table = table_shape.table
        for row_index, row in enumerate(table.rows):
            for column_index, cell in enumerate(row.cells):
                cell.text = f"H{row_index}-{column_index}" if row_index < 3 else f"D{column_index}"

    output = BytesIO()
    presentation.save(output)
    return output.getvalue()


class TemplateStudioTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(
            self.engine,
            tables=[
                User.__table__,
                MenuAccessPolicy.__table__,
                TemplateVersion.__table__,
                TemplateVersionAuditLog.__table__,
            ],
        )
        self.db = Session(self.engine)

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def test_docx_split_run_placeholder_is_reconstructed(self) -> None:
        content = _create_docx_bytes(split_placeholder=True, include_required=True)
        inspection = inspect_template_bytes(
            "pelantikan_nd_daring",
            "template.docx",
            content,
        )

        split_token = "(dt_employee.Unit Eselon II)"
        matches = [
            item
            for item in inspection.detected_placeholders
            if item.token == split_token
        ]
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0].count, 1)
        self.assertNotIn(split_token, inspection.missing_required_placeholders)
        self.assertEqual(inspection.validation_status, "valid")

    def test_pptx_split_run_placeholder_is_reconstructed(self) -> None:
        content = _create_pptx_bytes(split_placeholder=True, include_table=True)
        inspection = inspect_template_bytes(
            "sitasi_es3_standard",
            "template.pptx",
            content,
        )

        split_token = "(dt_employee.Unit Eselon II)"
        matches = [
            item
            for item in inspection.detected_placeholders
            if item.token == split_token
        ]
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0].count, 1)

    def test_security_rejections_cover_extension_header_archive_and_contracts(self) -> None:
        docx = _create_docx_bytes(split_placeholder=True, include_required=True)
        with self.assertRaises(TemplateSecurityError) as bad_extension:
            inspect_template_bytes("pelantikan_nd_daring", "template.exe", docx)
        self.assertEqual(bad_extension.exception.status_code, 415)

        with self.assertRaises(TemplateSecurityError) as fake_zip:
            inspect_template_bytes("pelantikan_nd_daring", "template.docx", b"NOT-A-ZIP")
        self.assertEqual(fake_zip.exception.code, "invalid_magic_bytes")

        with self.assertRaises(TemplateSecurityError) as corrupted:
            inspect_template_bytes(
                "pelantikan_nd_daring",
                "template.docx",
                b"PK\x03\x04corrupted",
            )
        self.assertIn(corrupted.exception.code, {"invalid_zip", "missing_ooxml_manifest"})

        missing_placeholder = _create_docx_bytes(
            split_placeholder=True,
            include_required=False,
        )
        inspection = inspect_template_bytes(
            "pelantikan_nd_daring",
            "template.docx",
            missing_placeholder,
        )
        self.assertEqual(inspection.validation_status, "invalid")
        self.assertGreater(len(inspection.missing_required_placeholders), 0)

        pptx = _create_pptx_bytes(split_placeholder=False, include_table=False)
        shape_inspection = inspect_template_bytes(
            "candidate_profile_single",
            "template.pptx",
            pptx,
        )
        self.assertGreater(len(shape_inspection.missing_required_shape_ids), 0)
        self.assertEqual(shape_inspection.validation_status, "invalid")

    def test_full_template_lifecycle_and_no_deleted_version_collision(self) -> None:
        import tempfile
        from pathlib import Path

        with tempfile.TemporaryDirectory() as temporary_directory:
            storage_root = Path(temporary_directory)
            with patch.dict(
                os.environ,
                {"TEMPLATE_STORAGE_ROOT": str(storage_root)},
                clear=False,
            ):
                docx = _create_docx_bytes(split_placeholder=True, include_required=True)

                first = upload_template_version(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    filename="first.docx",
                    content=docx,
                    activate=True,
                    actor_user="admin",
                )
                resolved_first = resolve_template("pelantikan_nd_daring", self.db)
                self.assertEqual(resolved_first.source, "custom")
                self.assertEqual(resolved_first.version_number, first.version.version_number)

                second = upload_template_version(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    filename="second.docx",
                    content=docx,
                    activate=True,
                    actor_user="admin",
                )
                self.assertEqual(second.version.version_number, 2)
                resolved_second = resolve_template("pelantikan_nd_daring", self.db)
                self.assertEqual(resolved_second.version_number, 2)

                activate_template_version(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    version_id=first.version.id,
                    actor_user="admin",
                )
                resolved_rollback = resolve_template("pelantikan_nd_daring", self.db)
                self.assertEqual(resolved_rollback.version_number, first.version.version_number)

                reset_slot_to_default(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    reason="Test reset",
                    actor_user="admin",
                )
                resolved_default = resolve_template("pelantikan_nd_daring", self.db)
                self.assertEqual(resolved_default.source, "bundled_default")
                self.assertIsNone(resolved_default.version_id)

                deleted = soft_delete_template_version(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    version_id=first.version.id,
                    actor_user="admin",
                )
                self.assertTrue(deleted.deleted)

                reuploaded = upload_template_version(
                    self.db,
                    slot_key="pelantikan_nd_daring",
                    filename="third.docx",
                    content=docx,
                    activate=True,
                    actor_user="admin",
                )
                self.assertEqual(reuploaded.version.version_number, 3)

                resolved_reuploaded = resolve_template("pelantikan_nd_daring", self.db)
                self.assertEqual(resolved_reuploaded.source, "custom")
                self.assertEqual(resolved_reuploaded.version_number, 3)

    def test_non_admin_users_receive_403_on_template_api(self) -> None:
        def override_history_db():
            yield self.db

        non_admin = SimpleNamespace(user="viewer", auth_level=1, name="Viewer")
        app.dependency_overrides[get_history_db] = override_history_db
        app.dependency_overrides[get_current_user] = lambda: non_admin
        app.dependency_overrides[get_optional_current_user] = lambda: non_admin
        try:
            client = TestClient(app, raise_server_exceptions=False)
            slots_response = client.get("/api/templates/slots")
            inspect_response = client.post(
                "/api/templates/pelantikan_nd_daring/inspect",
                files={
                    "file": (
                        "template.docx",
                        _create_docx_bytes(
                            split_placeholder=True,
                            include_required=True,
                        ),
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    )
                },
            )
            self.assertEqual(slots_response.status_code, 403)
            self.assertEqual(inspect_response.status_code, 403)
        finally:
            app.dependency_overrides.pop(get_history_db, None)
            app.dependency_overrides.pop(get_current_user, None)
            app.dependency_overrides.pop(get_optional_current_user, None)


if __name__ == "__main__":
    unittest.main()
