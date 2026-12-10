from datetime import date
from io import BytesIO

import openpyxl
import pandas as pd
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.history_db import Base
from app.models.abk_mutation_simulation import (  # noqa: F401
    AbkMutationSimulation,
    AbkMutationSimulationItem,
)
from app.models.unit_standard import UnitStandard
from app.services import abk_mutation_simulation_service


@pytest.fixture()
def db_session():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = SessionLocal()
    session.add_all(
        [
            UnitStandard(
                id=1,
                unit_name="Kanwil DJPb Prov. Aceh",
                kode_unit="W1",
                unit_type="Kantor Wilayah",
                provinsi="Aceh",
                region="Sumatera",
                total_standard=2,
                staff_standard=1,
                is_active=True,
            ),
            UnitStandard(
                id=2,
                unit_name="KPPN Banda Aceh",
                kode_unit="K1",
                unit_type="KPPN",
                kelas="KPPN Tipe A1",
                provinsi="Aceh",
                region="Sumatera",
                total_standard=2,
                staff_standard=2,
                is_active=True,
            ),
            UnitStandard(
                id=3,
                unit_name="KPPN Nonaktif",
                kode_unit="K9",
                unit_type="KPPN",
                provinsi="Aceh",
                region="Sumatera",
                total_standard=5,
                staff_standard=4,
                is_active=False,
            ),
        ]
    )
    session.commit()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def sample_pbn_df(monkeypatch):
    df = pd.DataFrame(
        [
            {
                "NIP": "199001012015031001",
                "Nama Gelar": "Budi Santoso, S.E.",
                "Unit Kerja": "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Aceh",
                "EselonId": 8,  # Staff
                "Eselon": "Pelaksana",
                "Tanggal Lahir": "1990-01-01",
            },
            {
                "NIP": "196806011995031002",
                "Nama Gelar": "Siti Aminah, M.M.",
                "Unit Kerja": "Kanwil DJPb Prov. Aceh",
                "EselonId": 4,  # Non-staff, retiring within 1y of 2026-01-01 (turns 58 on 2026-06-01)
                "Eselon": "IV.a",
                "Tanggal Lahir": "1968-06-01",
            },
            {
                "NIP": "199203032018011003",
                "Nama Gelar": "Andi Wijaya",
                "Unit Kerja": "KPPN Banda Aceh",
                "EselonId": 8,  # Staff
                "Eselon": "Pelaksana",
                "Tanggal Lahir": "1992-03-03",
            },
        ]
    )
    monkeypatch.setattr(
        "app.repositories.pbn_dashboard_repository.load_pbnopen_source",
        lambda: df.copy(),
    )
    return df


def _make_excel_bytes(rows: list[list[object]]) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Simulasi Mutasi"
    for row in rows:
        ws.append(row)
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


def test_simulation_crud_keyword_search_finalize_and_revert(db_session, sample_pbn_df):
    today = date(2026, 1, 1)

    created = abk_mutation_simulation_service.create_simulation(
        db_session, "Mutasi Q1 2026", "Skenario awal", "alice"
    )
    assert created["name"] == "Mutasi Q1 2026"
    assert created["is_finalized"] is False
    assert created["has_pending_changes"] is True

    # Multi-keyword search across name + unit
    search = abk_mutation_simulation_service.search_employees("Budi Aceh", today=today)
    assert len(search["employees"]) == 1
    assert search["employees"][0]["nip"] == "199001012015031001"
    assert search["employees"][0]["is_staff"] is True
    assert search["employees"][0]["unit_name"] == "Kanwil DJPb Prov. Aceh"

    # Add draft move: Budi (Staff) Kanwil Aceh -> KPPN Banda Aceh
    draft = abk_mutation_simulation_service.upsert_simulation_item(
        db_session,
        created["id"],
        "199001012015031001",
        target_unit_id=2,
        target_unit_name=None,
        notes="Pemenuhan ABK",
        username="alice",
        today=today,
    )
    assert draft["is_finalized"] is False
    assert draft["has_pending_changes"] is True
    # Impacted units are NOT computed until finalized
    assert draft["impacted_units"] == []
    assert draft["effective_moves_count"] == 0

    # Finalize computes impacted_units and clears has_pending_changes
    finalized = abk_mutation_simulation_service.finalize_simulation(
        db_session, created["id"], "alice", today=today
    )
    assert finalized["is_finalized"] is True
    assert finalized["has_pending_changes"] is False
    assert finalized["finalized_by"] == "alice"
    assert finalized["effective_moves_count"] == 1
    assert len(finalized["impacted_units"]) == 2

    by_name = {u["unit_name"]: u for u in finalized["impacted_units"]}
    kanwil = by_name["Kanwil DJPb Prov. Aceh"]
    kppn = by_name["KPPN Banda Aceh"]

    assert kanwil["before_total_bezetting"] == 2
    assert kanwil["after_total_bezetting"] == 1
    assert kanwil["before_staff_bezetting"] == 1
    assert kanwil["after_staff_bezetting"] == 0
    assert kppn["before_total_bezetting"] == 1
    assert kppn["after_total_bezetting"] == 2

    # Subsequent draft edit marks has_pending_changes=True while keeping latest finalized impacted_units
    draft_2 = abk_mutation_simulation_service.upsert_simulation_item(
        db_session,
        created["id"],
        "199203032018011003",
        target_unit_id=1,
        target_unit_name=None,
        notes="Tukar",
        username="bob",
        today=today,
    )
    assert len(draft_2["items"]) == 2
    assert draft_2["is_finalized"] is True
    assert draft_2["has_pending_changes"] is True
    assert draft_2["effective_moves_count"] == 1  # Still reflects finalized snapshot

    # Revert restores draft items to latest finalized snapshot (1 item)
    reverted = abk_mutation_simulation_service.revert_simulation_to_finalized(
        db_session, created["id"], "bob", today=today
    )
    assert len(reverted["items"]) == 1
    assert reverted["items"][0]["nip"] == "199001012015031001"
    assert reverted["has_pending_changes"] is False

    # Bulk upsert staged items adds/updates multiple moves in one call
    bulked = abk_mutation_simulation_service.bulk_upsert_simulation_items(
        db_session,
        created["id"],
        [
            {"nip": "196806011995031002", "target_unit_id": 2, "notes": "Batch 1"},
            {"nip": "199203032018011003", "target_unit_id": 1, "notes": "Batch 2"},
        ],
        "bob",
        today=today,
    )
    assert len(bulked["items"]) == 3
    assert bulked["has_pending_changes"] is True

    # Update & delete simulation
    updated = abk_mutation_simulation_service.update_simulation(
        db_session, created["id"], "Mutasi Q1 Final", "Revisi", "bob"
    )
    assert updated["name"] == "Mutasi Q1 Final"

    abk_mutation_simulation_service.delete_simulation(db_session, created["id"])
    assert abk_mutation_simulation_service.list_simulations(db_session)["simulations"] == []


def test_excel_template_and_import_append_and_replace(db_session, sample_pbn_df):
    today = date(2026, 1, 1)
    sim = abk_mutation_simulation_service.create_simulation(
        db_session, "Excel Test", None, "alice"
    )

    template_bytes = abk_mutation_simulation_service.export_import_template(db_session)
    wb = openpyxl.load_workbook(template_bytes)
    assert "Simulasi Mutasi" in wb.sheetnames
    assert "Referensi Unit Aktif" in wb.sheetnames

    excel_1 = _make_excel_bytes(
        [
            ["NIP", "Unit Tujuan", "Catatan"],
            ["199001012015031001", "KPPN Banda Aceh", "Pindah 1"],
            ["196806011995031002", "KPPN Banda Aceh", "Pindah pensiun <1th"],
            ["999999999999999999", "KPPN Banda Aceh", "NIP tidak ada"],
            ["199203032018011003", "KPPN Nonaktif", "Unit nonaktif"],
            ["199203032018011003", "KPPN Banda Aceh", "Unit sama"],
        ]
    )
    res_1 = abk_mutation_simulation_service.import_simulation_excel(
        db_session, sim["id"], excel_1, "mutasi.xlsx", "append", "alice", today=today
    )
    assert res_1["added_count"] == 2
    assert res_1["updated_count"] == 0
    assert res_1["skipped_count"] == 3
    assert len(res_1["errors"]) == 3

    # Finalize after import to compute retiring_1y movement
    fin_1 = abk_mutation_simulation_service.finalize_simulation(
        db_session, sim["id"], "alice", today=today
    )
    by_name = {u["unit_name"]: u for u in fin_1["impacted_units"]}
    assert by_name["Kanwil DJPb Prov. Aceh"]["before_retiring_1y_total"] == 1
    assert by_name["Kanwil DJPb Prov. Aceh"]["after_retiring_1y_total"] == 0
    assert by_name["KPPN Banda Aceh"]["after_retiring_1y_total"] == 1

    # Second append import updates existing NIP + adds a new NIP
    excel_2 = _make_excel_bytes(
        [
            ["NIP", "Unit Tujuan", "Catatan"],
            ["199001012015031001", "KPPN Banda Aceh", "Catatan baru"],
            ["199203032018011003", "Kanwil DJPb Prov. Aceh", "Tukar posisi"],
        ]
    )
    res_2 = abk_mutation_simulation_service.import_simulation_excel(
        db_session, sim["id"], excel_2, "mutasi2.xlsx", "append", "bob", today=today
    )
    assert res_2["added_count"] == 1
    assert res_2["updated_count"] == 1
    assert len(res_2["simulation"]["items"]) == 3

    # Replace mode clears prior rows and loads only the new file
    excel_3 = _make_excel_bytes(
        [
            ["NIP", "Unit Tujuan"],
            ["199203032018011003", "Kanwil DJPb Prov. Aceh"],
        ]
    )
    res_3 = abk_mutation_simulation_service.import_simulation_excel(
        db_session, sim["id"], excel_3, "mutasi3.xlsx", "replace", "bob", today=today
    )
    assert res_3["added_count"] == 1
    assert len(res_3["simulation"]["items"]) == 1
    assert res_3["simulation"]["items"][0]["nip"] == "199203032018011003"
