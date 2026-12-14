import unittest
from datetime import date, datetime
from io import BytesIO
from unittest.mock import patch

from openpyxl import load_workbook
import pandas as pd

from app.schemas.dataset import DatasetPreview
from app.schemas.pbn_dashboard import PbnDashboardFilters
from app.services.dataset_service import apply_auto_clean, export_excel
from app.services.pbn_dashboard_service import (
    build_pbn_dashboard,
    build_pbnopen_dashboard,
    get_pbn_dashboard_people,
    get_pbnopen_dashboard_people,
    get_pbnopen_retirement_people,
    get_pbnopen_rotation_people,
)
from app.storage.dataset_store import DatasetStore


class PbnDashboardRouteTests(unittest.TestCase):
    def test_dashboard_endpoints_are_registered(self) -> None:
        from main import app

        registered_routes = {
            (route.path, method)
            for route in app.routes
            for method in getattr(route, "methods", set())
        }

        self.assertIn(("/insights/pbn/dashboard/{dataset_id}", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/dashboard/{dataset_id}/people", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/dashboard", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/dashboard/people", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/dashboard/retirement-people", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/dashboard/rotation-people", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/dashboard/abk-map", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/download/columns", "POST"), registered_routes)
        self.assertIn(("/insights/pbn/database/download", "POST"), registered_routes)
        self.assertIn(("/insights-beta/pbn/dashboard", "POST"), registered_routes)
        self.assertIn(("/insights-beta/pbn/dashboard/people", "POST"), registered_routes)
        self.assertIn(("/insights-beta/pbn/dashboard/retirement-people", "POST"), registered_routes)
        self.assertIn(("/insights-beta/pbn/dashboard/rotation-people", "POST"), registered_routes)
        self.assertIn(("/admin/pbnopen-data-source/validate", "POST"), registered_routes)
        self.assertIn(("/admin/pbnopen-data-source/replace", "POST"), registered_routes)
        self.assertIn(("/export/powerpoint/baperjakat/{dataset_id}", "POST"), registered_routes)


class PbnDashboardTests(unittest.TestCase):
    def setUp(self) -> None:
        self.dataset_id = DatasetStore.save({
            "Sheet1": pd.DataFrame({
                "Nama Gelar": ["Alice", "Bob", "Cara", "Dedi"],
                "Jabatan": ["Analyst", "Manager", "Advisor", "Staff"],
                "Jurusan": ["IT", "Economics", "Math", "Law"],
                "Universitas/Sekolah Tinggi": ["University A", "University B", "University C", "University D"],
                "Sex": ["F", "M", "F", "M"],
                "Usia (th.)": [25, 35, 52, None],
                "TMT Jabatan": [
                    pd.Timestamp("2020-10-20"),
                    "01/01/2015",
                    date(2025, 6, 1),
                    None,
                ],
                "Eselon": ["III", "II", "III", "IV"],
                "Pendidikan Terakhir (Short)": ["S1", "S2", "S2", "S1"],
                "Rumpun Pdd Terakhir": ["Teknik", "Sosial", "Teknik", "Sains"],
                "Region Homebase": ["West", "East", "West", "North"],
                "Unit Eselon II": ["Unit A", "Unit B", "Unit A", "Unit C"],
                "Agama": ["Islam", "Kristen", "Islam", "Hindu"],
            })
        })

    def test_dashboard_result_cache_reuses_repeated_filters(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        filters = PbnDashboardFilters(name="cache-proof")
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            results = [
                build_pbnopen_dashboard(
                    filters,
                    today=date(2026, 1, 1),
                    use_cache=True,
                )
                for _ in range(4)
            ]

        self.assertIs(results[-1], results[-2])

    def test_database_dashboard_uses_same_aggregations_and_filters(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            result = build_pbnopen_dashboard(
                PbnDashboardFilters(region=["West"]),
                today=date(2026, 10, 19),
            )

        self.assertEqual(result["dataset_id"], "pbncleaner.fetch_pbnopen")
        self.assertEqual(result["total_employees"], 2)
        self.assertEqual(result["region_distribution"][0]["label"], "West")
        self.assertEqual(result["available_filters"]["region"], ["East", "North", "West"])

    def test_database_name_filter_matches_nama_gelar_keyword(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            dashboard = build_pbnopen_dashboard(
                PbnDashboardFilters(name="li"),
                today=date(2026, 10, 19),
            )
            people = get_pbnopen_dashboard_people(
                PbnDashboardFilters(name="li"),
                today=date(2026, 10, 19),
            )

        self.assertEqual(dashboard["total_employees"], 1)
        self.assertEqual([person["Nama"] for person in people["people"]], ["Alice"])

    def test_database_zona_filter_and_available_filters(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        with (
            patch("app.repositories.pbn_dashboard_repository.load_pbnopen_source", return_value=source),
            patch(
                "app.services.pbn_dashboard_service._load_unit_zona_by_name",
                return_value={"unit a": "Perintis", "unit b": "Mapan"},
            ),
        ):
            filtered = build_pbnopen_dashboard(
                PbnDashboardFilters(zona=["Perintis"]),
                today=date(2026, 10, 19),
            )
            unset_filtered = build_pbnopen_dashboard(
                PbnDashboardFilters(zona=["Belum Diatur"]),
                today=date(2026, 10, 19),
            )

        self.assertEqual(filtered["total_employees"], 2)
        self.assertEqual(
            filtered["available_filters"]["zona"],
            ["Perintis", "Berkembang", "Mapan", "Strategis", "Belum Diatur"],
        )
        self.assertEqual(unset_filtered["total_employees"], 1)

    def test_database_unit_region_filter_and_available_filters(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        with (
            patch("app.repositories.pbn_dashboard_repository.load_pbnopen_source", return_value=source),
            patch(
                "app.services.pbn_dashboard_service._load_unit_region_by_name",
                return_value={"unit a": "Sumatera", "unit b": "Jawa"},
            ),
        ):
            filtered = build_pbnopen_dashboard(
                PbnDashboardFilters(unit_region=["Sumatera"]),
                today=date(2026, 10, 19),
            )

        self.assertEqual(filtered["total_employees"], 2)
        self.assertEqual(filtered["available_filters"]["unit_region"], ["Jawa", "Sumatera"])

    def test_database_retirement_count_uses_60_for_2_11_and_58_for_other_eselon(self) -> None:
        source = pd.DataFrame({
            "Nama Gelar": ["II A", "Fungs Ahli Madya", "IV A", "Too Far", "Already Retired"],
            "NIP": ["001", "002", "003", "004", "005"],
            "Tanggal Lahir": [
                "15/11/1966",
                "15/12/1966",
                "15/12/1968",
                "15/01/2000",
                "15/06/1968",
            ],
            "Eselon": ["II.A", "Fungs. Ahli Madya", "IV.A", "IV.A", "IV.A"],
            "Eselon ID": [2, 11, 4, 4, 4],
            "Sex": ["M", "M", "F", "F", "F"],
            "Usia (th.)": [60, 60, 58, 26, 58],
            "TMT Jabatan": ["01/01/2000"] * 5,
            "Pendidikan Terakhir (Short)": ["S1"] * 5,
            "Rumpun Pdd Terakhir": ["Teknik"] * 5,
            "Region Homebase": ["West"] * 5,
            "Unit Eselon II": ["Unit A"] * 5,
            "Agama": ["Islam"] * 5,
        })
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            result = build_pbnopen_dashboard(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )

        self.assertEqual(result["retirement_count"], 3)

    def test_database_retirement_people_returns_required_columns_and_age_format(self) -> None:
        source = pd.DataFrame({
            "Nama Gelar": ["II A", "Fungs Ahli Madya", "IV A", "Too Far", "Already Retired"],
            "NIP": ["001", "002", "003", "004", "005"],
            "Jabatan": ["Kepala Kanwil", "Analis Madya", "Kepala Seksi", "Pelaksana", "Kepala Subbag"],
            "Tanggal Lahir": [
                "15/11/1966",
                "15/12/1966",
                "15/12/1968",
                "15/01/2000",
                "15/06/1968",
            ],
            "Eselon": ["II.A", "Fungs. Ahli Madya", "IV.A", "IV.A", "IV.A"],
            "Eselon ID": [2, 11, 4, 4, 4],
            "Sex": ["M", "M", "F", "F", "F"],
            "Usia (th.)": [59, 59, 57, 26, 58],
            "TMT Jabatan": ["01/01/2000"] * 5,
            "Pendidikan Terakhir (Short)": ["S1"] * 5,
            "Rumpun Pdd Terakhir": ["Teknik"] * 5,
            "Region Homebase": ["West"] * 5,
            "Unit Eselon II": ["Unit A", "Unit B", "Unit C", "Unit A", "Unit A"],
            "Agama": ["Islam"] * 5,
        })
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            result = get_pbnopen_retirement_people(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )
            filtered = get_pbnopen_retirement_people(
                PbnDashboardFilters(unit=["Unit C"]),
                today=date(2026, 10, 19),
            )

        self.assertEqual(result["dataset_id"], "pbncleaner.fetch_pbnopen")
        self.assertEqual(
            result["people"],
            [
                {
                    "nip": "001",
                    "nama_gelar": "II A",
                    "unit_eselon_ii": "Unit A",
                    "jabatan": "Kepala Kanwil",
                    "eselon": "II.A",
                    "age": "59 Y 11 M",
                    "tanggal_pensiun": "15/11/2026",
                },
                {
                    "nip": "002",
                    "nama_gelar": "Fungs Ahli Madya",
                    "unit_eselon_ii": "Unit B",
                    "jabatan": "Analis Madya",
                    "eselon": "Fungs. Ahli Madya",
                    "age": "59 Y 10 M",
                    "tanggal_pensiun": "15/12/2026",
                },
                {
                    "nip": "003",
                    "nama_gelar": "IV A",
                    "unit_eselon_ii": "Unit C",
                    "jabatan": "Kepala Seksi",
                    "eselon": "IV.A",
                    "age": "57 Y 10 M",
                    "tanggal_pensiun": "15/12/2026",
                },
            ],
        )
        self.assertEqual(len(filtered["people"]), 1)
        self.assertEqual(filtered["people"][0]["nip"], "003")

    def _forecast_source(self) -> pd.DataFrame:
        return pd.DataFrame({
            "Nama Gelar": ["A", "B", "C", "D"],
            "NIP": ["1", "2", "3", "4"],
            "Jabatan": ["J1", "J2", "J3", "J4"],
            "Tanggal Lahir": ["15/11/1968", "01/03/1969", "01/01/1971", "01/01/1990"],
            "Eselon": ["IV.A", "III.A", "Pelaksana", "Fungs. Ahli Madya"],
            "Eselon ID": [4, 3, 8, 11],
            "Sex": ["M"] * 4,
            "Usia (th.)": [57, 57, 55, 36],
            "TMT Jabatan": ["01/01/2000", "01/06/2022", "01/01/2024", None],
            "Pendidikan Terakhir (Short)": ["S1"] * 4,
            "Rumpun Pdd Terakhir": ["Teknik"] * 4,
            "Region Homebase": ["West"] * 4,
            "Unit Eselon II": ["Unit A", "Unit A", "Unit B", "Unit B"],
            "Agama": ["Islam"] * 4,
        })

    def test_database_retirement_forecast_buckets_horizons_and_eselon(self) -> None:
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=self._forecast_source(),
        ):
            result = build_pbnopen_dashboard(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )
            people_6m = get_pbnopen_retirement_people(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
                horizon_months=6,
            )

        forecast = {item["months"]: item for item in result["retirement_forecast"]}
        self.assertEqual(
            [forecast[m]["total"] for m in (3, 6, 12, 36, 60)],
            [1, 2, 2, 3, 3],
        )
        self.assertEqual(
            forecast[6]["by_eselon"],
            [{"label": "Eselon III", "count": 1}, {"label": "Eselon IV", "count": 1}],
        )
        self.assertEqual(forecast[6]["top_units"], [{"label": "Unit A", "count": 2}])
        self.assertEqual([p["nip"] for p in people_6m["people"]], ["1", "2"])
        self.assertEqual(people_6m["people"][1]["tanggal_pensiun"], "01/03/2027")

    def test_database_rotation_count_distribution_and_people(self) -> None:
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=self._forecast_source(),
        ):
            result = build_pbnopen_dashboard(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )
            people = get_pbnopen_rotation_people(
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )

        self.assertEqual(result["rotation_count"], 2)
        self.assertEqual(
            {item["label"]: item["count"] for item in result["tenure_distribution"]},
            {"<1 Th": 0, "1 - 3 Th": 1, "4 - 5 Th": 1, "6+ Th": 1, "Tidak diketahui": 1},
        )
        self.assertEqual([p["nip"] for p in people["people"]], ["1", "2"])
        self.assertEqual(people["people"][0]["masa_jabatan"], "26 Y 9 M")
        self.assertEqual(people["threshold_years"], 4)

    def test_database_people_uses_same_filters_and_shape(self) -> None:
        source = DatasetStore.get(self.dataset_id)["Sheet1"]
        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            result = get_pbnopen_dashboard_people(
                PbnDashboardFilters(region=["East"]),
                today=date(2026, 10, 19),
            )

        self.assertEqual(result["dataset_id"], "pbncleaner.fetch_pbnopen")
        self.assertEqual(len(result["people"]), 1)
        self.assertEqual(result["people"][0]["Nama"], "Bob")

    def test_dashboard_aggregates_all_rows_and_uses_51_plus_age_group(self) -> None:
        result = build_pbn_dashboard(
            self.dataset_id,
            "Sheet1",
            PbnDashboardFilters(),
            today=date(2026, 10, 19),
        )

        self.assertEqual(result["total_employees"], 4)
        self.assertEqual(
            {item["label"]: item["count"] for item in result["sex_distribution"]},
            {"F": 2, "M": 2},
        )
        self.assertEqual(
            {item["label"]: item["count"] for item in result["age_group_distribution"]},
            {"<20 Th": 0, "20 - 30 Th": 1, "31 - 40 Th": 1, "41 - 50 Th": 0, "51+ Th": 1, "Tidak diketahui": 1},
        )
        self.assertEqual(result["available_filters"]["tenure"], {"min": 1, "max": 11})

    def test_dashboard_reads_dataset_sheet_once(self) -> None:
        with patch.object(DatasetStore, "get", wraps=DatasetStore.get) as get_dataset:
            build_pbn_dashboard(
                self.dataset_id,
                "Sheet1",
                PbnDashboardFilters(),
                today=date(2026, 10, 19),
            )

        get_dataset.assert_called_once_with(self.dataset_id)

    def test_tenure_slider_filters_rows_by_completed_years(self) -> None:
        result = build_pbn_dashboard(
            self.dataset_id,
            "Sheet1",
            PbnDashboardFilters(tenure_min=5, tenure_max=5),
            today=date(2026, 10, 19),
        )

        self.assertEqual(result["total_employees"], 1)
        self.assertEqual(result["sex_distribution"][0]["label"], "F")
        self.assertEqual(result["region_distribution"][0]["label"], "West")

    def test_region_unit_and_rumpun_filters_recalculate_every_distribution(self) -> None:
        result = build_pbn_dashboard(
            self.dataset_id,
            "Sheet1",
            PbnDashboardFilters(
                region=["West"],
                unit=["Unit A"],
                rumpun=["Teknik"],
            ),
            today=date(2026, 10, 19),
        )

        self.assertEqual(result["total_employees"], 2)
        self.assertEqual(
            {item["label"]: item["count"] for item in result["sex_distribution"]},
            {"F": 2},
        )
        self.assertEqual(
            {item["label"]: item["count"] for item in result["religion_distribution"]},
            {"Islam": 2},
        )
        self.assertEqual(
            {item["label"]: item["count"] for item in result["age_group_distribution"]},
            {"<20 Th": 0, "20 - 30 Th": 1, "31 - 40 Th": 0, "41 - 50 Th": 0, "51+ Th": 1, "Tidak diketahui": 0},
        )
        self.assertEqual(result["available_filters"]["region"], ["East", "North", "West"])

    def test_filters_recalculate_every_distribution(self) -> None:
        result = build_pbn_dashboard(
            self.dataset_id,
            "Sheet1",
            PbnDashboardFilters(
                age_min=31,
                age_max=40,
                eselon=["II"],
                education=["S2"],
            ),
            today=date(2026, 10, 19),
        )

        self.assertEqual(result["total_employees"], 1)
        self.assertEqual(result["sex_distribution"][0]["label"], "M")
        self.assertEqual(result["region_distribution"][0]["label"], "East")
        self.assertEqual(result["education_group_distribution"][0]["label"], "Sosial")
        self.assertEqual(result["unit_distribution"][0]["label"], "Unit B")

    def test_people_table_contains_only_rows_matching_dashboard_filters(self) -> None:
        result = get_pbn_dashboard_people(
            self.dataset_id,
            "Sheet1",
            PbnDashboardFilters(region=["West"], unit=["Unit A"], rumpun=["Teknik"]),
            today=date(2026, 10, 19),
        )

        self.assertEqual([person["Nama"] for person in result["people"]], ["Alice", "Cara"])
        self.assertEqual(
            list(result["people"][0]),
            [
                "index",
                "Nama",
                "Eselon",
                "Jabatan",
                "Pendidikan Terakhir (Th.)",
                "Jurusan",
                "Universitas/Sekolah Tinggi",
                "Unit Eselon II",
                "Usia",
                "Agama",
                "Sex",
                "Region Homebase",
                "Rumpun Pendidikan",
            ],
        )

    def test_pbn_edu_hb_cleaning_strips_characters_and_converts_tmt_fields(self) -> None:
        columns = [f"Column {index}" for index in range(1, 91)]
        tmt_columns = [
            "TMT JF Keterampilan",
            "TMT JF Keahlian",
            "TMT JF Ahli Muda",
            "TMT JF Ahli Madya",
            "TMT Es4",
            "TMT Es3",
            "TMT Es2",
            "TMT Jabatan",
        ]
        for position, column in enumerate(tmt_columns, start=14):
            columns[position - 1] = column
        columns[21] = "Catatan"
        row = [f"value-{index}" for index in range(1, 91)]
        row[13:21] = ["'2025-07-07", "`09/08/2025`", None, None, None, None, None, "invalid-date"]
        row[21] = "a'b`c"
        rows = [row]
        dataset_id = DatasetStore.save({"Sheet1": pd.DataFrame(rows, columns=columns)})

        result = apply_auto_clean(dataset_id, "PBN Open + Edu + HB", "Sheet1")
        cleaned_row = result["rows"][0]

        self.assertEqual(cleaned_row["TMT JF Keterampilan"], pd.Timestamp("2025-07-07"))
        self.assertEqual(cleaned_row["TMT JF Keahlian"], pd.Timestamp("2025-08-09"))
        self.assertTrue(pd.isna(cleaned_row["TMT JF Ahli Muda"]))
        self.assertEqual(cleaned_row["TMT Jabatan"], "invalid-date")
        self.assertEqual(cleaned_row["Catatan"], "abc")
        cleaned_dataframe = DatasetStore.get(dataset_id)["Sheet1"]
        self.assertTrue(pd.api.types.is_datetime64_any_dtype(cleaned_dataframe["TMT JF Keterampilan"]))
        self.assertFalse(pd.api.types.is_datetime64_any_dtype(cleaned_dataframe["TMT Jabatan"]))
        self.assertEqual(
            result["cleaning_warnings"],
            ["TMT Jabatan: 1 value(s) could not be parsed and were preserved (cleaned row(s) 1)."],
        )
        self.assertEqual(result["columns"].count("TMT Jabatan"), 1)
        self.assertIsInstance(cleaned_row["TMT JF Keterampilan"], datetime)

        response = DatasetPreview(**result).model_dump(mode="json")
        self.assertEqual(response["cleaning_warnings"], result["cleaning_warnings"])
        self.assertEqual(response["rows"][0]["TMT JF Keterampilan"], "2025-07-07T00:00:00")

        workbook = load_workbook(BytesIO(export_excel(dataset_id, "Sheet1")))
        worksheet = workbook["Sheet1"]
        date_column = result["columns"].index("TMT JF Keterampilan") + 1
        self.assertIsInstance(worksheet.cell(row=2, column=date_column).value, datetime)


class PbnDownloadServiceTests(unittest.TestCase):
    def test_download_columns_and_reference_enrichment(self) -> None:
        from app.schemas.pbn_dashboard import PbnDownloadRequest
        from app.services import pbn_download_service

        source = pd.DataFrame({
            "Nama Gelar": ["Alice", "Bob"],
            "Sex": ["F", "M"],
            "Usia (th.)": [30, 40],
            "TMT Jabatan": [date(2020, 1, 1), date(2022, 1, 1)],
            "Eselon": ["III", "IV"],
            "Pendidikan Terakhir (Short)": ["S1", "S2"],
            "Rumpun Pdd Terakhir": ["Teknik", "Sosial"],
            "Region Homebase": ["Jawa", "Sumatera"],
            "Unit Eselon II": ["Kanwil Jawa Barat", "Kanwil Sumatera Utara"],
            "Unit Kerja": [
                "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Jawa Barat",
                "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Sumatera Utara",
            ],
            "Agama": ["Islam", "Kristen"],
        })

        with patch("app.repositories.pbn_dashboard_repository.load_pbnopen_source", return_value=source):
            catalog = pbn_download_service.get_download_columns(PbnDashboardFilters(eselon=["III"]))

        self.assertEqual(catalog["total_rows"], 1)
        self.assertEqual(catalog["unfiltered_rows"], 2)
        source_cols = [c for c in catalog["columns"] if c["group"] == "source"]
        location_cols = [c for c in catalog["columns"] if c["group"] == "location"]
        ref_key_cols = [c for c in catalog["columns"] if c["group"] == "ref_keys"]
        self.assertTrue(all(c["default_selected"] for c in source_cols))
        self.assertTrue(all(not c["default_selected"] for c in location_cols + ref_key_cols))

        fake_standards = {
            "units": [
                {
                    "id": 1,
                    "unit_name": "Kanwil DJPb Prov. Jawa Barat",
                    "kode_unit": "110",
                    "nomenklatur": "KANWIL JABAR",
                    "unit_type": "Kanwil",
                    "kelas": "A",
                    "provinsi": "Jawa Barat",
                    "region": "Jawa",
                    "latitude": -6.9,
                    "longitude": 107.6,
                    "total_standard": 100,
                    "staff_standard": 70,
                    "zona": "Strategis",
                }
            ]
        }
        request = PbnDownloadRequest(
            filters=PbnDashboardFilters(eselon=["III"]),
            columns=[
                "src:Nama Gelar",
                "ref_abk:unit_type",
                "ref_abk:provinsi",
                "ref_abk:zona",
                "ref_key:eselon_id",
            ],
            format="xlsx",
            ignore_filters=False,
        )
        with (
            patch("app.repositories.pbn_dashboard_repository.load_pbnopen_source", return_value=source),
            patch("app.services.unit_standard_service.list_unit_standards", return_value=fake_standards),
            patch("app.services.pbn_download_service._load_reference_id_map", return_value={"iii": 3}),
        ):
            xlsx_bytes, media_type, filename = pbn_download_service.export_pbnopen_dataset(request, db=None)  # type: ignore[arg-type]

        self.assertTrue(filename.endswith(".xlsx"))
        self.assertIn("spreadsheetml", media_type)
        wb = load_workbook(BytesIO(xlsx_bytes))
        ws = wb["Insight Hub Data"]
        headers = [cell.value for cell in ws[1]]
        rows = list(ws.iter_rows(min_row=2, values_only=True))
        self.assertEqual(
            headers,
            [
                "Nama Gelar",
                "Ref Lokasi · Tipe Unit",
                "Ref Lokasi · Provinsi",
                "Ref Lokasi · Zona Unit",
                "Ref Key · eselon_id",
            ],
        )
        self.assertEqual(rows, [("Alice", "Kanwil", "Jawa Barat", "Strategis", 3)])

    def test_export_xlsx_strips_illegal_excel_characters_and_formulas(self) -> None:
        from app.schemas.pbn_dashboard import PbnDownloadRequest
        from app.services import pbn_download_service

        source = pd.DataFrame({
            "Nama Gelar": ["Alice\x0b\x07", "\x0b=SUM(1,2)", b"Raw\x0cBytes"],
            "Sex": ["F", "M", "M"],
            "Usia (th.)": [30, 40, float("inf")],
            "TMT Jabatan": [date(2020, 1, 1), date(2022, 1, 1), None],
            "Eselon": ["III", "IV", "Pelaksana"],
            "Pendidikan Terakhir (Short)": ["S1", "S2", "S1"],
            "Rumpun Pdd Terakhir": ["Teknik", "Sosial", "Ekonomi"],
            "Region Homebase": ["Jawa", "Sumatera", "Jawa"],
            "Unit Eselon II": ["Kanwil Jawa Barat", "Kanwil Sumatera Utara", "Setditjen"],
            "Agama": ["Islam", "Kristen", "Islam"],
        })
        request = PbnDownloadRequest(
            columns=["src:Nama Gelar", "src:Usia (th.)"],
            format="xlsx",
            ignore_filters=True,
        )
        with patch("app.repositories.pbn_dashboard_repository.load_pbnopen_source", return_value=source):
            xlsx_bytes, _, _ = pbn_download_service.export_pbnopen_dataset(request, db=None)  # type: ignore[arg-type]

        wb = load_workbook(BytesIO(xlsx_bytes))
        ws = wb["Insight Hub Data"]
        rows = list(ws.iter_rows(min_row=2, values_only=True))
        self.assertEqual(
            rows,
            [
                ("Alice", 30),
                ("'=SUM(1,2)", 40),
                ("RawBytes", None),
            ],
        )

    def test_download_endpoint_wraps_unexpected_errors_in_http_exception(self) -> None:
        from fastapi import HTTPException
        from app.api.insights_beta import download_pbnopen_dataset_endpoint
        from app.schemas.pbn_dashboard import PbnDownloadRequest

        request = PbnDownloadRequest(columns=["src:NIP"], format="xlsx")
        with (
            patch("app.api.insights_beta.export_pbnopen_dataset", side_effect=Exception("unexpected boom")),
            self.assertLogs("app.api.insights_beta", level="ERROR"),
        ):
            with self.assertRaises(HTTPException) as ctx:
                download_pbnopen_dataset_endpoint(request, db=None)  # type: ignore[arg-type]
        self.assertEqual(ctx.exception.status_code, 500)
        self.assertEqual(ctx.exception.detail, "Failed to generate dataset export file.")


if __name__ == "__main__":
    unittest.main()
