from datetime import datetime, timezone
from decimal import Decimal
import unittest

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.history_db import Base
from app.models.performance_kinerja import (
    PerformanceCorrectionEditLog,
    PerformanceKinerjaDataset,
    PerformanceKinerjaRecord,
    PerformanceKinerjaRecordAudit,
)
from app.services.kinerja import dashboard as kinerja_dashboard
from app.services.kinerja import records as kinerja_records
from app.services.kinerja.cache import invalidate_dashboard_cache


def _status_for(npk: str) -> str:
    value = Decimal(npk)
    if value >= 115:
        return "Sangat Istimewa"
    if value >= 110:
        return "Istimewa"
    if value >= 100:
        return "Tinggi"
    if value >= 90:
        return "Sedang"
    return "Rendah"


class PerformanceDashboardCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(
            self.engine,
            tables=[
                PerformanceCorrectionEditLog.__table__,
                PerformanceKinerjaDataset.__table__,
                PerformanceKinerjaRecord.__table__,
                PerformanceKinerjaRecordAudit.__table__,
            ],
        )
        self.session = Session(self.engine)
        invalidate_dashboard_cache()
        self.addCleanup(self.engine.dispose)
        self.addCleanup(self.session.close)

    def seed_period(
        self,
        period: str,
        rows: list[tuple[str, str, str, str]],
    ) -> PerformanceKinerjaDataset:
        dataset = PerformanceKinerjaDataset(
            period=period,
            row_count=len(rows),
            revision=1,
            employee_source="fetch_pbnopen",
            uploaded_at=datetime.now(timezone.utc),
            uploaded_by_user="admin",
            uploaded_by_name="Admin",
        )
        self.session.add(dataset)
        self.session.flush()
        for nip, npk, unit_ii, unit_iii in rows:
            self.session.add(
                PerformanceKinerjaRecord(
                    dataset_id=dataset.id,
                    nip=nip,
                    nama=f"Pegawai {nip[-4:]}",
                    unit_eselon_ii=unit_ii,
                    unit_eselon_iii=unit_iii,
                    unit_eselon_iv="Seksi A",
                    eselon="III",
                    npk=Decimal(npk),
                    nhk=Decimal(npk),
                    nkp_awal=Decimal(npk),
                    nko=Decimal(npk),
                    nkp_perhitungan=Decimal(npk),
                    status_nkp_perhitungan=_status_for(npk),
                    nkp_akhir=Decimal(npk),
                )
            )
        self.session.commit()
        return dataset

    def seed_two_quarters(self) -> None:
        self.seed_period(
            "Q2-2026",
            [
                ("123456789012345671", "90", "Unit A", "Sub A"),
                ("123456789012345672", "80", "Unit A", "Sub B"),
            ],
        )
        self.seed_period(
            "Q3-2026",
            [
                ("123456789012345671", "100", "Unit A", "Sub A"),
                ("123456789012345672", "90", "Unit A", "Sub B"),
            ],
        )

    def test_dashboard_keeps_unit_payload_compact_by_default(self) -> None:
        self.seed_two_quarters()

        dashboard = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
        )

        self.assertEqual(dashboard["previous_period"], "Q2-2026")
        self.assertEqual(dashboard["units"][0]["comparison"], {})
        unit_metrics = dashboard["units"][0]
        self.assertEqual(unit_metrics["average_npk"], 95)
        self.assertEqual(unit_metrics["average_nkp_awal"], 95)
        self.assertEqual(unit_metrics["average_nkp_perhitungan"], 95)
        self.assertEqual(unit_metrics["average_nkp_akhir"], 95)
        self.assertEqual(unit_metrics["nkp_akhir_status_counts"]["Tinggi"], 1)
        self.assertEqual(unit_metrics["nkp_akhir_status_counts"]["Sedang"], 1)
        self.assertEqual(
            dashboard["overview_comparison"]["average_npk"]["delta"],
            10,
        )

        with_comparisons = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
            include_unit_comparisons=True,
        )
        self.assertEqual(
            with_comparisons["units"][0]["comparison"]["average_npk"]["current"],
            95,
        )
        self.assertEqual(
            with_comparisons["units"][0]["comparison"]["average_npk"]["previous"],
            85,
        )

    def test_unit_comparison_returns_the_selected_node_only(self) -> None:
        self.seed_two_quarters()

        unit = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii="Unit A",
        )
        self.assertEqual(unit["label"], "Unit A")
        self.assertEqual(unit["previous_period"], "Q2-2026")
        self.assertEqual(
            unit["comparison"]["average_npk"],
            {
                "current": 95.0,
                "previous": 85.0,
                "delta": 10.0,
                "percentage_change": 11.76,
            },
        )

        sub_unit = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii="Unit A",
            unit_eselon_iii="Sub A",
        )
        self.assertEqual(sub_unit["label"], "Unit A · Sub A")
        self.assertEqual(sub_unit["comparison"]["average_npk"]["current"], 100)
        self.assertEqual(sub_unit["comparison"]["average_npk"]["previous"], 90)

        with self.assertRaisesRegex(ValueError, "No records"):
            kinerja_dashboard.get_unit_comparison(
                self.session,
                "Q3-2026",
                unit_eselon_ii="Unit Tidak Ada",
            )

    def test_unit_comparison_without_previous_period_is_empty(self) -> None:
        self.seed_period(
            "Q3-2026",
            [("123456789012345671", "100", "Unit A", "Sub A")],
        )

        comparison = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii="Unit A",
        )

        self.assertIsNone(comparison["previous_period"])
        self.assertEqual(comparison["comparison"], {})

    def test_unit_comparison_matches_renamed_kanwil_between_quarters(self) -> None:
        self.seed_period(
            "Q2-2026",
            [
                (
                    "123456789012345671",
                    "90",
                    "Kanwil DJPb Prov. Sumatera Utara",
                    "Bagian Umum",
                )
            ],
        )
        self.seed_period(
            "Q3-2026",
            [
                (
                    "123456789012345671",
                    "100",
                    "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Sumatera Utara",
                    "Bagian Umum",
                )
            ],
        )

        comparison = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii=(
                "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Sumatera Utara"
            ),
        )

        self.assertEqual(comparison["previous_period"], "Q2-2026")
        self.assertEqual(comparison["comparison"]["employee_count"]["current"], 1)
        self.assertEqual(comparison["comparison"]["employee_count"]["previous"], 1)
        self.assertEqual(comparison["comparison"]["average_npk"]["current"], 100)
        self.assertEqual(comparison["comparison"]["average_npk"]["previous"], 90)

    def test_unit_comparison_follows_the_active_eselon_filter(self) -> None:
        q2_dataset = self.seed_period(
            "Q2-2026",
            [
                ("123456789012345671", "90", "Unit A", "Sub A"),
                ("123456789012345672", "80", "Unit A", "Sub B"),
            ],
        )
        q3_dataset = self.seed_period(
            "Q3-2026",
            [
                ("123456789012345671", "100", "Unit A", "Sub A"),
                ("123456789012345672", "90", "Unit A", "Sub B"),
            ],
        )
        second_nip = "123456789012345672"
        for dataset in (q2_dataset, q3_dataset):
            record = self.session.scalars(
                select(PerformanceKinerjaRecord).where(
                    PerformanceKinerjaRecord.dataset_id == dataset.id,
                    PerformanceKinerjaRecord.nip == second_nip,
                )
            ).one()
            record.eselon = "IV"
        self.session.commit()

        overall = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii="Unit A",
        )
        self.assertEqual(overall["comparison"]["employee_count"]["current"], 2)
        self.assertEqual(overall["comparison"]["employee_count"]["previous"], 2)
        self.assertEqual(overall["comparison"]["average_npk"]["current"], 95)

        filtered = kinerja_dashboard.get_unit_comparison(
            self.session,
            "Q3-2026",
            unit_eselon_ii="Unit A",
            eselon=["III"],
        )
        self.assertEqual(filtered["comparison"]["employee_count"]["current"], 1)
        self.assertEqual(filtered["comparison"]["employee_count"]["previous"], 1)
        self.assertEqual(filtered["comparison"]["average_npk"]["current"], 100)
        self.assertEqual(filtered["comparison"]["average_npk"]["previous"], 90)

        with self.assertRaisesRegex(ValueError, "No records"):
            kinerja_dashboard.get_unit_comparison(
                self.session,
                "Q3-2026",
                unit_eselon_ii="Unit A",
                eselon=["II"],
            )

    def test_overview_npk_maksimal_ranking_follows_filters(self) -> None:
        self.seed_period(
            "Q3-2026",
            [
                ("123456789012345671", "120", "Unit A", "Sub A"),
                ("123456789012345672", "100", "Unit A", "Sub B"),
                ("123456789012345673", "100", "Unit B", "Sub C"),
            ],
        )

        dashboard = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
        )
        ranking = dashboard["overview_unit_npk_maksimal"]
        self.assertEqual([item["label"] for item in ranking], ["Unit A", "Unit B"])
        self.assertEqual(ranking[0]["employee_count"], 2)
        self.assertEqual(ranking[0]["npk_maksimal_count"], 1)
        self.assertEqual(ranking[0]["npk_maksimal_percentage"], 50)
        self.assertEqual(ranking[1]["npk_maksimal_percentage"], 0)

        filtered = kinerja_dashboard.get_dashboard(
            self.session,
            ["Unit A"],
            [],
            "Q3-2026",
        )
        self.assertEqual(
            [item["label"] for item in filtered["overview_unit_npk_maksimal"]],
            ["Unit A"],
        )
        self.assertIs(
            dashboard["overview_unit_npk_maksimal"],
            kinerja_dashboard.get_dashboard(
                self.session,
                None,
                [],
                "Q3-2026",
            )["overview_unit_npk_maksimal"],
        )

    def test_dashboard_reuses_derived_caches(self) -> None:
        self.seed_two_quarters()

        first = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
            unit_eselon=["III"],
        )
        second = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
            unit_eselon=["III"],
        )

        self.assertIs(first["overview_comparison"], second["overview_comparison"])
        self.assertIs(first["units"], second["units"])
        self.assertIs(first["unit_eselon_ii_options"], second["unit_eselon_ii_options"])

    def test_record_metadata_is_built_lazily(self) -> None:
        dataset = self.seed_period(
            "Q3-2026",
            [("123456789012345671", "100", "Unit A", "Sub A")],
        )
        cache = kinerja_dashboard._get_dashboard_cache(self.session, dataset)
        self.assertFalse(cache.record_metadata_built)
        self.assertEqual(cache.record_filter_options, {})

        result = kinerja_records.get_records(
            self.session,
            1,
            50,
            "",
            {},
            "nama",
            "asc",
            "Q3-2026",
        )

        self.assertTrue(cache.record_metadata_built)
        self.assertEqual(result["filter_options"]["eselon"], ["III"])

    def test_dashboard_units_do_not_require_a_previous_period(self) -> None:
        self.seed_period(
            "Q3-2026",
            [("123456789012345671", "100", "Unit A", "Sub A")],
        )
        dashboard = kinerja_dashboard.get_dashboard(
            self.session,
            None,
            [],
            "Q3-2026",
            include_unit_comparisons=True,
        )
        self.assertIsNone(dashboard["previous_period"])
        self.assertEqual(dashboard["overview_comparison"], {})
        self.assertEqual(dashboard["units"][0]["comparison"], {})

    def test_dashboard_does_not_touch_previous_period_metadata(self) -> None:
        self.seed_two_quarters()
        previous_dataset = self.session.scalars(
            select(PerformanceKinerjaDataset).where(
                PerformanceKinerjaDataset.period == "Q2-2026"
            )
        ).one()
        self.session.expunge(previous_dataset)

        kinerja_dashboard.get_dashboard(self.session, None, [], "Q3-2026")

        previous_dataset = self.session.merge(previous_dataset)
        cache = kinerja_dashboard._get_dashboard_cache(self.session, previous_dataset)
        self.assertFalse(cache.record_metadata_built)


if __name__ == "__main__":
    unittest.main()
