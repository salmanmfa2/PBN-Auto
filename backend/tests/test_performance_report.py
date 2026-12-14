import unittest
from datetime import datetime, timezone
from decimal import Decimal
from io import BytesIO
from types import SimpleNamespace

from fastapi.testclient import TestClient
from pptx import Presentation
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.auth import get_optional_current_user
from app.history_db import Base, get_history_db
from app.models.menu_access import MenuAccessPolicy
from app.models.performance_kinerja import (
    PerformanceKinerjaDataset,
    PerformanceKinerjaRecord,
)
from app.services.kinerja import cache as kinerja_cache
from app.services.kinerja import report as kinerja_report
from app.services.kinerja import report_pptx as kinerja_report_pptx
from main import app


def _make_record(
    dataset_id: int,
    nip: str,
    nama: str,
    unit: str,
    eselon: str,
    *,
    npk: str,
    nkp_awal: str,
    nkp_perhitungan: str,
    status_perhitungan: str,
    nkp_akhir: str,
    koreksi: str = "0",
    hukdis: str = "0",
    pelanggaran: str = "0",
    perilaku: str = "0",
) -> PerformanceKinerjaRecord:
    return PerformanceKinerjaRecord(
        dataset_id=dataset_id,
        nip=nip,
        nama=nama,
        unit_eselon_ii=unit,
        unit_eselon_iii=f"Sub {unit}",
        unit_eselon_iv=f"Seksi {unit}",
        eselon=eselon,
        nhk=Decimal("100"),
        npk=Decimal(npk),
        nhk_kalibrasi=Decimal("100"),
        npk_kalibrasi=Decimal(npk),
        nkp_awal=Decimal(nkp_awal),
        nilai_hukuman_disiplin=Decimal(hukdis),
        nilai_dampak_pelanggaran_disiplin=Decimal(pelanggaran),
        nilai_dampak_perilaku=Decimal(perilaku),
        nilai_koreksi=Decimal(koreksi),
        nko=Decimal("100"),
        nkp_perhitungan=Decimal(nkp_perhitungan),
        status_nkp_perhitungan=status_perhitungan,
        formula_used="90:10",
        nkp_akhir=Decimal(nkp_akhir),
    )


class PerformanceReportTests(unittest.TestCase):
    def setUp(self) -> None:
        kinerja_cache.invalidate_dashboard_cache()
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(
            self.engine,
            tables=[
                MenuAccessPolicy.__table__,
                PerformanceKinerjaDataset.__table__,
                PerformanceKinerjaRecord.__table__,
            ],
        )
        self.db = Session(self.engine)
        self.user = SimpleNamespace(
            auth_level=5,
            user="guestkinerja",
            name="Visitor Kinerja",
        )

        def override_db():
            yield self.db

        app.dependency_overrides[get_history_db] = override_db
        app.dependency_overrides[get_optional_current_user] = lambda: self.user
        self.client = TestClient(app, raise_server_exceptions=False)

        self._seed_datasets()

    def tearDown(self) -> None:
        app.dependency_overrides.pop(get_history_db, None)
        app.dependency_overrides.pop(get_optional_current_user, None)
        kinerja_cache.invalidate_dashboard_cache()
        self.db.close()
        self.engine.dispose()

    def _seed_datasets(self) -> None:
        q2 = PerformanceKinerjaDataset(
            period="Q2-2026",
            row_count=4,
            revision=1,
            employee_source="fetch_pbnopen",
            uploaded_at=datetime(2026, 7, 1, tzinfo=timezone.utc),
            uploaded_by_user="admin",
            uploaded_by_name="Admin",
        )
        q3 = PerformanceKinerjaDataset(
            period="Q3-2026",
            row_count=6,
            revision=1,
            employee_source="fetch_pbnopen",
            uploaded_at=datetime(2026, 10, 1, tzinfo=timezone.utc),
            uploaded_by_user="admin",
            uploaded_by_name="Admin",
        )
        self.db.add_all([q2, q3])
        self.db.flush()

        q2_records = [
            _make_record(
                q2.id, "199001012020011001", "Pegawai 1", "Direktorat A", "Eselon III",
                npk="120", nkp_awal="114", nkp_perhitungan="114", status_perhitungan="Istimewa",
                nkp_akhir="116", koreksi="2",
            ),
            _make_record(
                q2.id, "199001012020011002", "Pegawai 2", "Direktorat A", "Pelaksana",
                npk="110", nkp_awal="112", nkp_perhitungan="112", status_perhitungan="Istimewa",
                nkp_akhir="112", koreksi="0", hukdis="-1",
            ),
            _make_record(
                q2.id, "199001012020011003", "Pegawai 3", "Kanwil DJPb Prov. Bali", "Eselon IV",
                npk="120", nkp_awal="111", nkp_perhitungan="111", status_perhitungan="Istimewa",
                nkp_akhir="111",
            ),
            _make_record(
                q2.id, "199001012020011004", "Pegawai 4", "Direktorat Zero", "Pelaksana",
                npk="100", nkp_awal="104", nkp_perhitungan="104", status_perhitungan="Tinggi",
                nkp_akhir="104",
            ),
        ]

        q3_records = [
            # Upgraded to Sangat Istimewa via +3 correction
            _make_record(
                q3.id, "199001012020011001", "Pegawai 1", "Direktorat A", "Eselon III",
                npk="120", nkp_awal="113", nkp_perhitungan="113", status_perhitungan="Istimewa",
                nkp_akhir="116", koreksi="3",
            ),
            # Downgraded from Sangat Istimewa to Istimewa via -4 correction
            _make_record(
                q3.id, "199001012020011002", "Pegawai 2", "Direktorat A", "Pelaksana",
                npk="112", nkp_awal="116", nkp_perhitungan="116", status_perhitungan="Sangat Istimewa",
                nkp_akhir="112", koreksi="-4", hukdis="-1",
            ),
            # 100% NPK 120 in Kanwil DJPb Prov. Bali
            _make_record(
                q3.id, "199001012020011003", "Pegawai 3", "Kanwil DJPb Prov. Bali", "Eselon IV",
                npk="120", nkp_awal="116", nkp_perhitungan="116", status_perhitungan="Sangat Istimewa",
                nkp_akhir="116",
            ),
            # 50% NPK 120 in Kanwil DJPb Prov. Jawa Timur (with pelanggaran & perilaku flags)
            _make_record(
                q3.id, "199001012020011004", "Pegawai 4", "Kanwil DJPb Prov. Jawa Timur", "Pelaksana",
                npk="120", nkp_awal="112", nkp_perhitungan="111", status_perhitungan="Istimewa",
                nkp_akhir="113", koreksi="2", pelanggaran="-1",
            ),
            _make_record(
                q3.id, "199001012020011005", "Pegawai 5", "Kanwil DJPb Prov. Jawa Timur", "Fungsional",
                npk="108", nkp_awal="108", nkp_perhitungan="107", status_perhitungan="Tinggi",
                nkp_akhir="107", perilaku="-1",
            ),
            # 0% NPK 120 in Direktorat Zero (must be excluded from Top 5 and Lowest 5)
            _make_record(
                q3.id, "199001012020011006", "Pegawai 6", "Direktorat Zero", "Pelaksana",
                npk="105", nkp_awal="105", nkp_perhitungan="105", status_perhitungan="Tinggi",
                nkp_akhir="105",
            ),
        ]
        self.db.add_all(q2_records + q3_records)
        self.db.commit()

    def test_report_summary_aggregates_transitions_rankings_and_labels(self) -> None:
        summary = kinerja_report.get_report_summary(
            self.db,
            period="Q3-2026",
            generated_by="Visitor Kinerja",
        )

        self.assertEqual(summary["quarter"], "Q3")
        self.assertEqual(summary["year"], "2026")
        self.assertEqual(summary["previous_period"], "Q2-2026")
        self.assertEqual(summary["unit_label"], "DJPb")
        self.assertEqual(summary["eselon_label"], "All")
        self.assertFalse(summary["has_custom_units"])

        # KPI omits nhk/nko
        kpi = summary["kpi"]
        self.assertEqual(kpi["employee_count"], 6)
        self.assertNotIn("average_nhk", kpi)
        self.assertNotIn("average_nko", kpi)
        self.assertIsNotNone(kpi["average_npk"])
        self.assertIsNotNone(kpi["average_nkp_awal"])
        self.assertIsNotNone(kpi["average_nkp_perhitungan"])
        self.assertIsNotNone(kpi["average_nkp_akhir"])

        # Corrections & status transitions
        corr = summary["correction"]
        self.assertEqual(corr["count"], 3)
        self.assertEqual(corr["positive_count"], 2)
        self.assertEqual(corr["negative_count"], 1)
        self.assertEqual(corr["upgraded_to_sangat_istimewa_count"], 1)
        self.assertEqual(corr["downgraded_from_sangat_istimewa_count"], 1)
        self.assertEqual(corr["top_corrected_units"][0]["label"], "Direktorat A")

        # Governance counts & QoQ delta
        gov = summary["governance"]
        self.assertEqual(gov["hukdis_count"], 1)
        self.assertEqual(gov["hukdis_delta"], 0)
        self.assertEqual(gov["dampak_pelanggaran_count"], 1)
        self.assertEqual(gov["dampak_pelanggaran_delta"], 1)
        self.assertEqual(gov["dampak_perilaku_count"], 1)
        self.assertEqual(gov["dampak_perilaku_delta"], 1)

        # NPK 120 Top 5 & Lowest 5 strictly exclude 0% units ("Direktorat Zero")
        top_labels = [u["label"] for u in summary["npk_maksimal_top5"]]
        low_labels = [u["label"] for u in summary["npk_maksimal_lowest5"]]
        self.assertNotIn("Direktorat Zero", top_labels)
        self.assertNotIn("Direktorat Zero", low_labels)
        self.assertEqual(top_labels[0], "Kanwil DJPb Prov. Bali")
        self.assertEqual(low_labels[0], "Direktorat A")

        # Eselon breakdown present
        self.assertTrue(any(item["eselon"] == "Pelaksana" for item in summary["eselon_summary"]))

    def test_custom_unit_filter_and_pptx_generation(self) -> None:
        summary = kinerja_report.get_report_summary(
            self.db,
            unit_eselon_ii=["Direktorat A", "Kanwil DJPb Prov. Bali"],
            eselons=["Eselon III", "Pelaksana"],
            period="Q3-2026",
            generated_by="Salman M",
        )
        self.assertEqual(summary["unit_label"], "Custom")
        self.assertEqual(summary["eselon_label"], "Eselon III, Pelaksana")
        self.assertTrue(summary["has_custom_units"])

        pptx_bytes = kinerja_report_pptx.build_performance_report_pptx(summary)
        prs = Presentation(BytesIO(pptx_bytes))

        # Slide 1 (overview) + Slide 2 (units) + Slide 3 (custom unit list appendix)
        self.assertEqual(len(prs.slides), 3)

        slide1_texts = [s.text for s in prs.slides[0].shapes if s.has_text_frame]
        self.assertTrue(any("Laporan Penilaian Kinerja Q3 2026" in t for t in slide1_texts))
        self.assertTrue(any(t.strip() == "Custom" for t in slide1_texts))
        self.assertTrue(any("Dicetak oleh Salman M pada" in t for t in slide1_texts))

        footer_shape = next(s for s in prs.slides[0].shapes if s.name == "TextBox 14")
        self.assertGreaterEqual(footer_shape.width.inches, 7.5)

        slide2_names = {s.name for s in prs.slides[1].shapes}
        self.assertNotIn("Rectangle: Rounded Corners 7", slide2_names)
        self.assertNotIn("Rectangle: Rounded Corners 160", slide2_names)

        slide3_texts = " ".join(s.text for s in prs.slides[2].shapes if s.has_text_frame)
        self.assertIn("DAFTAR UNIT ESELON II TERPILIH", slide3_texts)
        self.assertIn("1. Direktorat A", slide3_texts)
        self.assertIn("2. Kanwil DJPb Prov. Bali", slide3_texts)

    def test_visitor_level_5_can_fetch_report_summary_and_pptx_endpoints(self) -> None:
        summary_res = self.client.get("/performance/report-summary?period=Q3-2026")
        self.assertEqual(summary_res.status_code, 200)
        payload = summary_res.json()
        self.assertEqual(payload["generated_by"], "Visitor Kinerja")
        self.assertEqual(payload["quarter"], "Q3")
        self.assertEqual(payload["year"], "2026")

        pptx_res = self.client.get("/performance/exports/report-pptx?period=Q3-2026")
        self.assertEqual(pptx_res.status_code, 200)
        self.assertEqual(
            pptx_res.headers["content-type"],
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        )
        self.assertIn("laporan-kinerja-Q3-2026.pptx", pptx_res.headers["content-disposition"])
        self.assertGreater(len(pptx_res.content), 10_000)


if __name__ == "__main__":
    unittest.main()
