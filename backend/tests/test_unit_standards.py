import unittest
from datetime import date
from unittest.mock import patch

import pandas as pd
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.history_db import Base
from app.models.unit_standard import UnitStandard
from app.schemas.pbn_dashboard import PbnDashboardFilters
from app.services import pbn_dashboard_service, unit_standard_service


class UnitStandardsTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:", future=True)
        Base.metadata.create_all(self.engine, tables=[UnitStandard.__table__])
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)
        self.db = self.SessionLocal()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def test_seed_from_referensi_lokasi_loads_all_units_and_preserves_standards(self) -> None:
        seeded = unit_standard_service.seed_unit_locations(self.db)
        self.assertEqual(seeded, 217)

        listed = unit_standard_service.list_unit_standards(self.db)
        self.assertEqual(listed["total_units"], 217)
        self.assertEqual(listed["configured_units"], 0)
        aceh = next(u for u in listed["units"] if u["unit_name"] == "Kanwil DJPb Prov. Aceh")
        self.assertEqual(aceh["kode_unit"], "W1")
        self.assertIsNotNone(aceh["latitude"])
        self.assertIsNotNone(aceh["longitude"])

        unit_standard_service.bulk_update_unit_standards(
            self.db,
            [{"id": aceh["id"], "total_standard": 40, "staff_standard": 25}],
            "admin_test",
        )
        # Re-seed should not overwrite configured standards
        unit_standard_service.seed_unit_locations(self.db)
        refreshed = unit_standard_service.list_unit_standards(self.db)
        aceh_after = next(u for u in refreshed["units"] if u["id"] == aceh["id"])
        self.assertEqual(aceh_after["total_standard"], 40)
        self.assertEqual(aceh_after["staff_standard"], 25)
        self.assertEqual(refreshed["configured_units"], 1)

    def test_template_export_and_import_updates_standards(self) -> None:
        unit_standard_service.seed_unit_locations(self.db)
        template_bytes = unit_standard_service.export_unit_standards_template(self.db).getvalue()

        df = pd.read_excel(template_bytes)
        df.loc[df["Unit Kerja"] == "KPPN Banda Aceh (A1)", "Total Standard"] = 30
        df.loc[df["Unit Kerja"] == "KPPN Banda Aceh (A1)", "Staff Standard (Es. 5,7,8,9,10)"] = 22
        from io import BytesIO
        buf = BytesIO()
        df.to_excel(buf, index=False)

        result = unit_standard_service.import_unit_standards_file(
            self.db,
            buf.getvalue(),
            "standar.xlsx",
            "admin_import",
        )
        self.assertGreaterEqual(result["updated_count"], 1)
        banda = next(u for u in result["units"] if u["unit_name"] == "KPPN Banda Aceh (A1)")
        self.assertEqual(banda["total_standard"], 30)
        self.assertEqual(banda["staff_standard"], 22)

    def test_abk_map_separates_total_and_staff_eselon_ids(self) -> None:
        unit_standard_service.seed_unit_locations(self.db)
        listed = unit_standard_service.list_unit_standards(self.db)
        aceh = next(u for u in listed["units"] if u["unit_name"] == "Kanwil DJPb Prov. Aceh")
        unit_standard_service.bulk_update_unit_standards(
            self.db,
            [{"id": aceh["id"], "total_standard": 4, "staff_standard": 2}],
            "admin_test",
        )

        source = pd.DataFrame({
            "Nama Gelar": ["Kepala", "Pelaksana 1", "JF Muda", "Pengawas"],
            "NIP": ["1", "2", "3", "4"],
            "Unit Kerja": [
                "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Aceh",
                "Kanwil DJPb Prov. Aceh",
                "Kanwil DJPb Prov. Aceh",
                "Kanwil DJPb Prov. Aceh",
            ],
            "Unit Eselon II": ["Kanwil Aceh"] * 4,
            "Eselon": ["II.A", "Pelaksana", "Fungs. Ahli Muda", "IV.A"],
            "Eselon ID": [2, 8, 10, 4],
            "Tanggal Lahir": ["01/01/1990", "01/03/1969", "01/01/1992", "01/01/1985"],
            "Sex": ["M", "M", "F", "F"],
            "Usia (th.)": [36, 57, 34, 41],
            "TMT Jabatan": ["01/01/2020"] * 4,
            "Pendidikan Terakhir (Short)": ["S2", "S1", "S1", "S1"],
            "Rumpun Pdd Terakhir": ["Ekonomi"] * 4,
            "Region Homebase": ["Sumatera"] * 4,
            "Agama": ["Islam"] * 4,
        })

        with patch(
            "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
            return_value=source,
        ):
            abk_map = pbn_dashboard_service.get_pbnopen_abk_map(
                PbnDashboardFilters(),
                self.db,
                today=date(2026, 10, 19),
            )

        aceh_map = next(u for u in abk_map["units"] if u["unit_name"] == "Kanwil DJPb Prov. Aceh")
        self.assertEqual(aceh_map["total_bezetting"], 4)
        self.assertEqual(aceh_map["total_fulfillment_pct"], 100.0)
        self.assertEqual(aceh_map["staff_bezetting"], 2)  # eselon_id 8 and 10
        self.assertEqual(aceh_map["staff_fulfillment_pct"], 100.0)
        self.assertEqual(aceh_map["retiring_1y_total"], 1)
        self.assertEqual(aceh_map["retiring_1y_staff"], 1)
        self.assertEqual(abk_map["summary"]["overall_total_bezetting"], 4)
        self.assertEqual(abk_map["summary"]["overall_staff_bezetting"], 2)
