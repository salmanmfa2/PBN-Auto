import io
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from fastapi.testclient import TestClient
from pypdf import PdfWriter
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.fragment_petikan import _extract_fragment_name, _sanitize_filename
from app.api.auth import get_current_user, get_optional_current_user
from app.history_db import Base, get_history_db
from app.models.menu_access import MenuAccessPolicy
from main import app


class FragmentPetikanTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine, tables=[MenuAccessPolicy.__table__])
        self.db = Session(self.engine)

        def override_history_db():
            yield self.db

        app.dependency_overrides[get_history_db] = override_history_db

    def tearDown(self) -> None:
        app.dependency_overrides.pop(get_history_db, None)
        self.db.close()
        self.engine.dispose()
    def test_extract_fragment_name_uses_first_sdr_nip_match(self) -> None:
        text = "Sdr.  Ahmad Wijaya, S.E. (NIP 123 Sdr. Kedua (NIP 456"
        self.assertEqual(
            _extract_fragment_name(text),
            "Ahmad Wijaya, S.E.",
        )

    def test_sanitize_filename_limits_length_and_removes_invalid_characters(self) -> None:
        value = "Nama/Orang:*<>? \"Jawaban\" " + ("X" * 80)
        sanitized = _sanitize_filename(value)
        self.assertLessEqual(len(sanitized), 50)
        self.assertNotRegex(sanitized, r'[<>:"/\\|?*]')

    def test_extract_fragment_name_accepts_custom_markers(self) -> None:
        text = "Pegawai: Ahmad Wijaya | ID 123"
        self.assertEqual(
            _extract_fragment_name(text, "Pegawai:", "| ID"),
            "Ahmad Wijaya",
        )

    def test_split_endpoint_returns_two_page_and_three_page_zip_fragments(self) -> None:
        user = type("User", (), {"user": "owner", "auth_level": 4})()
        app.dependency_overrides[get_current_user] = lambda: user
        app.dependency_overrides[get_optional_current_user] = lambda: user
        try:
            client = TestClient(app)
            for pages in (2, 3, 4):
                pdf_bytes = self._create_pdf(6)
                response = client.post(
                    "/fragment-petikan/split",
                    data={"pages_per_fragment": str(pages)},
                    files={"file": ("source.pdf", pdf_bytes, "application/pdf")},
                )
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.headers["content-type"], "application/zip")
                with ZipFile(io.BytesIO(response.content), "r") as archive:
                    expected_count = 6 // pages + (1 if 6 % pages else 0)
                    self.assertEqual(len(archive.namelist()), expected_count)
        finally:
            app.dependency_overrides.pop(get_current_user, None)
            app.dependency_overrides.pop(get_optional_current_user, None)

    def test_split_endpoint_supports_custom_markers_ignored_pages_and_remainder(self) -> None:
        user = type("User", (), {"user": "owner", "auth_level": 4})()
        app.dependency_overrides[get_current_user] = lambda: user
        app.dependency_overrides[get_optional_current_user] = lambda: user
        try:
            client = TestClient(app)
            response = client.post(
                "/fragment-petikan/split",
                data={
                    "pages_per_fragment": "3",
                    "start_marker": "Nama:",
                    "end_marker": "| NIP",
                    "ignored_pages": "2-3",
                },
                files={"file": ("source.pdf", self._create_pdf(6), "application/pdf")},
            )
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.headers["x-ignored-page-count"], "2")
            self.assertEqual(response.headers["x-leftover-page-count"], "1")
            with ZipFile(io.BytesIO(response.content), "r") as archive:
                self.assertEqual(len(archive.namelist()), 2)
        finally:
            app.dependency_overrides.pop(get_current_user, None)
            app.dependency_overrides.pop(get_optional_current_user, None)

    def _create_pdf(self, pages_per_fragment: int) -> bytes:
        writer = PdfWriter()
        for index in range(pages_per_fragment):
            writer.add_blank_page(width=612, height=792)
        output = io.BytesIO()
        writer.write(output)
        return output.getvalue()



if __name__ == "__main__":
    unittest.main()
