from __future__ import annotations

from datetime import date, datetime, timezone
from io import BytesIO
import json
from typing import Any, Literal

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
import pandas as pd
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.abk_mutation_simulation import (
    AbkMutationSimulation,
    AbkMutationSimulationItem,
)
from app.repositories import pbn_dashboard_repository
from app.services import pbn_dashboard_service, unit_standard_service


def _clean_nip(value: Any) -> str:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    text = str(value).strip()
    if text.startswith("'") or text.startswith("`"):
        text = text[1:].strip()
    if text.endswith(".0") and text[:-2].isdigit():
        text = text[:-2]
    return text.replace(" ", "")


def _clean_text(value: Any) -> str:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    return str(value).strip()


def _load_employee_index_and_unit_counts(
    today: date | None = None,
) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, int]]]:
    effective_today = today or date.today()
    source = pbn_dashboard_repository.load_pbnopen_source()

    def _find_col(normalized_names: tuple[str, ...]) -> str | None:
        by_norm = {
            pbn_dashboard_service._normalize_column_name(col): col
            for col in source.columns
        }
        for target in normalized_names:
            if target in by_norm:
                return by_norm[target]
        return None

    nip_col = _find_col(("nip", "nip18", "nipbaru"))
    name_col = _find_col(("namagelar", "nama", "namapegawai", "fullname", "name"))
    unit_col = _find_col(("unitkerja", "uniteselonii", "unit", "namasatker", "satker"))
    eselon_id_col = _find_col(("eselonid",))
    eselon_label_col = _find_col(("eselon", "jeniseselon", "jabataneselon"))
    birth_col = _find_col(("tanggallahir", "tgllahir"))

    eselon_id_by_label = (
        pbn_dashboard_service._load_eselon_id_by_label()
        if eselon_id_col is None
        else {}
    )
    eselon_id_by_nip: dict[str, int] | None = None
    one_year_end = pbn_dashboard_service._add_months(effective_today, 12)

    employees_by_nip: dict[str, dict[str, Any]] = {}
    counts_by_unit: dict[str, dict[str, int]] = {}

    for _, row in source.iterrows():
        unit_name = (
            unit_standard_service.normalize_unit_kerja_name(row[unit_col])
            if unit_col is not None
            else ""
        )
        nip_val = _clean_nip(row[nip_col]) if nip_col is not None else ""
        emp_name = _clean_text(row[name_col]) if name_col is not None else ""
        eselon_label = (
            pbn_dashboard_service._display_category(row[eselon_label_col])
            if eselon_label_col is not None
            else ""
        )

        eselon_id = 0
        if eselon_id_col is not None:
            try:
                eselon_id = int(row[eselon_id_col])
            except (TypeError, ValueError):
                eselon_id = 0
        else:
            if eselon_label:
                label_key = eselon_label.casefold()
                if label_key in eselon_id_by_label:
                    eselon_id = eselon_id_by_label[label_key]
                elif label_key == "ii.b" and "ii.a" in eselon_id_by_label:
                    eselon_id = eselon_id_by_label["ii.a"]
            if eselon_id == 0 and nip_val:
                if eselon_id_by_nip is None:
                    eselon_id_by_nip = (
                        pbn_dashboard_service._load_dt_employee_eselon_by_nip()
                    )
                if nip_val in eselon_id_by_nip:
                    eselon_id = eselon_id_by_nip[nip_val]
            if eselon_id == 0 and eselon_label:
                label_key = eselon_label.casefold()
                if label_key in {"ii.a", "fungs. ahli madya"}:
                    eselon_id = 2 if label_key == "ii.a" else 11

        is_staff = eselon_id in unit_standard_service.STAFF_ESELON_IDS
        is_retiring_1y = False
        if birth_col is not None:
            birth_date = pbn_dashboard_service._parse_birth_date(row[birth_col])
            if birth_date is not None:
                ret_age = (
                    60
                    if eselon_id in pbn_dashboard_service.RETIREMENT_60_ESELON_IDS
                    else 58
                )
                ret_date = pbn_dashboard_service._add_months(birth_date, ret_age * 12)
                if effective_today < ret_date <= one_year_end:
                    is_retiring_1y = True

        if unit_name:
            key = unit_name.casefold()
            bucket = counts_by_unit.setdefault(
                key,
                {"total": 0, "staff": 0, "ret_total": 0, "ret_staff": 0},
            )
            bucket["total"] += 1
            if is_staff:
                bucket["staff"] += 1
            if is_retiring_1y:
                bucket["ret_total"] += 1
                if is_staff:
                    bucket["ret_staff"] += 1

        if nip_val:
            employees_by_nip[nip_val] = {
                "nip": nip_val,
                "name": emp_name or nip_val,
                "unit_name": unit_name,
                "eselon_id": eselon_id,
                "eselon_label": eselon_label or None,
                "is_staff": is_staff,
                "is_retiring_1y": is_retiring_1y,
            }

    return employees_by_nip, counts_by_unit


def _build_unit_lookups(
    db: Session,
) -> tuple[
    list[dict[str, Any]],
    dict[int, dict[str, Any]],
    dict[str, dict[str, Any]],
    dict[str, dict[str, Any]],
]:
    standards_data = unit_standard_service.list_unit_standards(db)
    units = standards_data["units"]
    by_id: dict[int, dict[str, Any]] = {}
    by_name: dict[str, dict[str, Any]] = {}
    by_code: dict[str, dict[str, Any]] = {}
    for unit in units:
        by_id[int(unit["id"])] = unit
        by_name[unit["unit_name"].casefold()] = unit
        if unit.get("nomenklatur"):
            by_name.setdefault(str(unit["nomenklatur"]).strip().casefold(), unit)
        if unit.get("kode_unit"):
            by_code[str(unit["kode_unit"]).strip().casefold()] = unit
    return units, by_id, by_name, by_code


def _resolve_target_unit(
    by_id: dict[int, dict[str, Any]],
    by_name: dict[str, dict[str, Any]],
    by_code: dict[str, dict[str, Any]],
    target_unit_id: int | None,
    target_unit_name: str | None,
) -> dict[str, Any] | None:
    if target_unit_id is not None:
        return by_id.get(int(target_unit_id))
    normalized = unit_standard_service.normalize_unit_kerja_name(target_unit_name)
    if not normalized:
        return None
    key = normalized.casefold()
    if key in by_name:
        return by_name[key]
    if key in by_code:
        return by_code[key]
    return None


def _normalize_snapshot_entries(entries: list[dict[str, Any]]) -> list[tuple[str, int | None, str, str]]:
    return sorted(
        (
            str(e.get("nip") or "").strip(),
            int(e["target_unit_id"]) if e.get("target_unit_id") is not None else None,
            str(e.get("target_unit_name") or "").strip(),
            str(e.get("notes") or "").strip(),
        )
        for e in entries
    )


def _serialize_items_snapshot(items: list[AbkMutationSimulationItem]) -> str:
    payload = [
        {
            "nip": item.nip,
            "target_unit_id": item.target_unit_id,
            "target_unit_name": item.target_unit_name,
            "notes": item.notes,
            "created_by": item.created_by,
            "created_at": item.created_at.isoformat() if item.created_at else None,
        }
        for item in sorted(items, key=lambda x: x.nip)
    ]
    return json.dumps(payload, ensure_ascii=False)


def _parse_finalized_snapshot(raw_json: str | None) -> list[dict[str, Any]] | None:
    if raw_json is None:
        return None
    try:
        parsed = json.loads(raw_json)
        if isinstance(parsed, list):
            return parsed
    except (TypeError, ValueError):
        pass
    return None


def _has_pending_changes(sim: AbkMutationSimulation, items: list[AbkMutationSimulationItem]) -> bool:
    snapshot = _parse_finalized_snapshot(sim.finalized_snapshot_json)
    if snapshot is None:
        return True
    current_norm = _normalize_snapshot_entries(
        [
            {
                "nip": item.nip,
                "target_unit_id": item.target_unit_id,
                "target_unit_name": item.target_unit_name,
                "notes": item.notes,
            }
            for item in items
        ]
    )
    finalized_norm = _normalize_snapshot_entries(snapshot)
    return current_norm != finalized_norm


def list_simulations(db: Session) -> dict[str, Any]:
    sims = db.scalars(
        select(AbkMutationSimulation)
        .options(selectinload(AbkMutationSimulation.items))
        .order_by(AbkMutationSimulation.updated_at.desc(), AbkMutationSimulation.id.desc())
    ).all()

    return {
        "simulations": [
            {
                "id": sim.id,
                "name": sim.name,
                "description": sim.description,
                "item_count": len(sim.items),
                "is_finalized": sim.finalized_snapshot_json is not None,
                "has_pending_changes": _has_pending_changes(sim, sim.items),
                "finalized_by": sim.finalized_by,
                "finalized_at": sim.finalized_at,
                "created_by": sim.created_by,
                "updated_by": sim.updated_by,
                "created_at": sim.created_at,
                "updated_at": sim.updated_at,
            }
            for sim in sims
        ]
    }


def create_simulation(
    db: Session,
    name: str,
    description: str | None,
    username: str,
) -> dict[str, Any]:
    cleaned_name = name.strip()
    if not cleaned_name:
        raise ValueError("Nama skenario simulasi tidak boleh kosong.")
    now = datetime.now(timezone.utc)
    sim = AbkMutationSimulation(
        name=cleaned_name,
        description=(description or "").strip() or None,
        created_by=username,
        updated_by=username,
        created_at=now,
        updated_at=now,
    )
    db.add(sim)
    db.commit()
    db.refresh(sim)
    return {
        "id": sim.id,
        "name": sim.name,
        "description": sim.description,
        "item_count": 0,
        "is_finalized": False,
        "has_pending_changes": True,
        "finalized_by": None,
        "finalized_at": None,
        "created_by": sim.created_by,
        "updated_by": sim.updated_by,
        "created_at": sim.created_at,
        "updated_at": sim.updated_at,
    }


def update_simulation(
    db: Session,
    simulation_id: int,
    name: str | None,
    description: str | None,
    username: str,
) -> dict[str, Any]:
    sim = db.scalar(
        select(AbkMutationSimulation)
        .options(selectinload(AbkMutationSimulation.items))
        .where(AbkMutationSimulation.id == simulation_id)
    )
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")
    if name is not None:
        cleaned_name = name.strip()
        if not cleaned_name:
            raise ValueError("Nama skenario simulasi tidak boleh kosong.")
        sim.name = cleaned_name
    if description is not None:
        sim.description = description.strip() or None
    sim.updated_by = username
    sim.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sim)

    return {
        "id": sim.id,
        "name": sim.name,
        "description": sim.description,
        "item_count": len(sim.items),
        "is_finalized": sim.finalized_snapshot_json is not None,
        "has_pending_changes": _has_pending_changes(sim, sim.items),
        "finalized_by": sim.finalized_by,
        "finalized_at": sim.finalized_at,
        "created_by": sim.created_by,
        "updated_by": sim.updated_by,
        "created_at": sim.created_at,
        "updated_at": sim.updated_at,
    }


def delete_simulation(db: Session, simulation_id: int) -> None:
    sim = db.get(AbkMutationSimulation, simulation_id)
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")
    db.delete(sim)
    db.commit()


def get_simulation_detail(
    db: Session,
    simulation_id: int,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.scalar(
        select(AbkMutationSimulation)
        .options(selectinload(AbkMutationSimulation.items))
        .where(AbkMutationSimulation.id == simulation_id)
    )
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")

    employees_by_nip, counts_by_unit = _load_employee_index_and_unit_counts(today=today)
    _, by_id, by_name, by_code = _build_unit_lookups(db)

    serialized_items: list[dict[str, Any]] = []
    unresolved_count = 0

    for item in sim.items:
        emp = employees_by_nip.get(item.nip)
        target_unit = _resolve_target_unit(
            by_id,
            by_name,
            by_code,
            item.target_unit_id,
            item.target_unit_name,
        )
        resolved_target_name = (
            target_unit["unit_name"]
            if target_unit is not None
            else unit_standard_service.normalize_unit_kerja_name(item.target_unit_name)
        )
        resolved_target_id = (
            int(target_unit["id"]) if target_unit is not None else item.target_unit_id
        )

        if emp is None:
            unresolved_count += 1
            serialized_items.append(
                {
                    "id": item.id,
                    "simulation_id": item.simulation_id,
                    "nip": item.nip,
                    "employee_name": f"(Tidak ditemukan: {item.nip})",
                    "source_unit_name": None,
                    "target_unit_id": resolved_target_id,
                    "target_unit_name": resolved_target_name,
                    "eselon_label": None,
                    "is_staff": False,
                    "is_retiring_1y": False,
                    "found_in_source": False,
                    "is_same_unit": False,
                    "notes": item.notes,
                    "created_by": item.created_by,
                    "created_at": item.created_at,
                }
            )
            continue

        source_unit_name = emp["unit_name"]
        is_same_unit = (
            bool(source_unit_name)
            and source_unit_name.casefold() == resolved_target_name.casefold()
        )
        serialized_items.append(
            {
                "id": item.id,
                "simulation_id": item.simulation_id,
                "nip": item.nip,
                "employee_name": emp["name"],
                "source_unit_name": source_unit_name or None,
                "target_unit_id": resolved_target_id,
                "target_unit_name": resolved_target_name,
                "eselon_label": emp["eselon_label"],
                "is_staff": bool(emp["is_staff"]),
                "is_retiring_1y": bool(emp["is_retiring_1y"]),
                "found_in_source": True,
                "is_same_unit": is_same_unit,
                "notes": item.notes,
                "created_by": item.created_by,
                "created_at": item.created_at,
            }
        )

    finalized_snapshot = _parse_finalized_snapshot(sim.finalized_snapshot_json)
    is_finalized = finalized_snapshot is not None
    has_pending_changes = _has_pending_changes(sim, sim.items)

    deltas: dict[str, dict[str, int]] = {}
    unit_display_names: dict[str, str] = {}
    effective_moves_count = 0
    impacted_units: list[dict[str, Any]] = []

    if is_finalized:
        for snap_item in finalized_snapshot:
            snap_nip = _clean_nip(snap_item.get("nip"))
            emp = employees_by_nip.get(snap_nip)
            if emp is None:
                continue
            target_unit = _resolve_target_unit(
                by_id,
                by_name,
                by_code,
                snap_item.get("target_unit_id"),
                snap_item.get("target_unit_name"),
            )
            resolved_target_name = (
                target_unit["unit_name"]
                if target_unit is not None
                else unit_standard_service.normalize_unit_kerja_name(
                    snap_item.get("target_unit_name")
                )
            )
            source_unit_name = emp["unit_name"]
            is_same_unit = (
                bool(source_unit_name)
                and source_unit_name.casefold() == resolved_target_name.casefold()
            )
            if is_same_unit or not resolved_target_name:
                continue

            is_staff = bool(emp["is_staff"])
            is_retiring_1y = bool(emp["is_retiring_1y"])
            effective_moves_count += 1

            if source_unit_name:
                src_key = source_unit_name.casefold()
                unit_display_names.setdefault(src_key, source_unit_name)
                src_delta = deltas.setdefault(
                    src_key,
                    {
                        "in_total": 0,
                        "out_total": 0,
                        "in_staff": 0,
                        "out_staff": 0,
                        "in_ret_total": 0,
                        "out_ret_total": 0,
                        "in_ret_staff": 0,
                        "out_ret_staff": 0,
                    },
                )
                src_delta["out_total"] += 1
                if is_staff:
                    src_delta["out_staff"] += 1
                if is_retiring_1y:
                    src_delta["out_ret_total"] += 1
                    if is_staff:
                        src_delta["out_ret_staff"] += 1

            dst_key = resolved_target_name.casefold()
            unit_display_names.setdefault(dst_key, resolved_target_name)
            dst_delta = deltas.setdefault(
                dst_key,
                {
                    "in_total": 0,
                    "out_total": 0,
                    "in_staff": 0,
                    "out_staff": 0,
                    "in_ret_total": 0,
                    "out_ret_total": 0,
                    "in_ret_staff": 0,
                    "out_ret_staff": 0,
                },
            )
            dst_delta["in_total"] += 1
            if is_staff:
                dst_delta["in_staff"] += 1
            if is_retiring_1y:
                dst_delta["in_ret_total"] += 1
                if is_staff:
                    dst_delta["in_ret_staff"] += 1

        for unit_key, delta in deltas.items():
            if delta["in_total"] == 0 and delta["out_total"] == 0:
                continue
            std_unit = by_name.get(unit_key)
            base = counts_by_unit.get(
                unit_key,
                {"total": 0, "staff": 0, "ret_total": 0, "ret_staff": 0},
            )
            before_total = base["total"]
            before_staff = base["staff"]
            before_ret_total = base["ret_total"]
            before_ret_staff = base["ret_staff"]

            after_total = max(0, before_total + delta["in_total"] - delta["out_total"])
            after_staff = max(0, before_staff + delta["in_staff"] - delta["out_staff"])
            after_ret_total = max(
                0, before_ret_total + delta["in_ret_total"] - delta["out_ret_total"]
            )
            after_ret_staff = max(
                0, before_ret_staff + delta["in_ret_staff"] - delta["out_ret_staff"]
            )

            impacted_units.append(
                {
                    "unit_id": int(std_unit["id"]) if std_unit is not None else None,
                    "unit_name": (
                        std_unit["unit_name"]
                        if std_unit is not None
                        else unit_display_names[unit_key]
                    ),
                    "kode_unit": std_unit["kode_unit"] if std_unit is not None else None,
                    "unit_type": std_unit["unit_type"] if std_unit is not None else None,
                    "kelas": std_unit["kelas"] if std_unit is not None else None,
                    "provinsi": std_unit["provinsi"] if std_unit is not None else None,
                    "region": std_unit["region"] if std_unit is not None else None,
                    "is_active": (
                        bool(std_unit.get("is_active", True))
                        if std_unit is not None
                        else True
                    ),
                    "total_standard": (
                        std_unit["total_standard"] if std_unit is not None else None
                    ),
                    "staff_standard": (
                        std_unit["staff_standard"] if std_unit is not None else None
                    ),
                    "before_total_bezetting": before_total,
                    "after_total_bezetting": after_total,
                    "before_staff_bezetting": before_staff,
                    "after_staff_bezetting": after_staff,
                    "before_retiring_1y_total": before_ret_total,
                    "after_retiring_1y_total": after_ret_total,
                    "before_retiring_1y_staff": before_ret_staff,
                    "after_retiring_1y_staff": after_ret_staff,
                    "incoming_total": delta["in_total"],
                    "outgoing_total": delta["out_total"],
                    "incoming_staff": delta["in_staff"],
                    "outgoing_staff": delta["out_staff"],
                }
            )

        impacted_units.sort(key=lambda item: item["unit_name"].casefold())

    return {
        "id": sim.id,
        "name": sim.name,
        "description": sim.description,
        "is_finalized": is_finalized,
        "has_pending_changes": has_pending_changes,
        "finalized_by": sim.finalized_by,
        "finalized_at": sim.finalized_at,
        "created_by": sim.created_by,
        "updated_by": sim.updated_by,
        "created_at": sim.created_at,
        "updated_at": sim.updated_at,
        "items": serialized_items,
        "impacted_units": impacted_units,
        "effective_moves_count": effective_moves_count,
        "unresolved_count": unresolved_count,
    }


def finalize_simulation(
    db: Session,
    simulation_id: int,
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.scalar(
        select(AbkMutationSimulation)
        .options(selectinload(AbkMutationSimulation.items))
        .where(AbkMutationSimulation.id == simulation_id)
    )
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")

    now = datetime.now(timezone.utc)
    sim.finalized_snapshot_json = _serialize_items_snapshot(sim.items)
    sim.finalized_by = username
    sim.finalized_at = now
    sim.updated_by = username
    sim.updated_at = now
    db.commit()
    return get_simulation_detail(db, simulation_id, today=today)


def revert_simulation_to_finalized(
    db: Session,
    simulation_id: int,
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.scalar(
        select(AbkMutationSimulation)
        .options(selectinload(AbkMutationSimulation.items))
        .where(AbkMutationSimulation.id == simulation_id)
    )
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")

    snapshot = _parse_finalized_snapshot(sim.finalized_snapshot_json)
    if snapshot is None:
        raise ValueError("Skenario ini belum pernah difinalisasi.")

    for existing in list(sim.items):
        db.delete(existing)
    db.flush()

    now = datetime.now(timezone.utc)
    for entry in snapshot:
        created_at = now
        if entry.get("created_at"):
            try:
                created_at = datetime.fromisoformat(str(entry["created_at"]))
            except ValueError:
                created_at = now
        db.add(
            AbkMutationSimulationItem(
                simulation_id=sim.id,
                nip=_clean_nip(entry.get("nip")),
                target_unit_id=(
                    int(entry["target_unit_id"])
                    if entry.get("target_unit_id") is not None
                    else None
                ),
                target_unit_name=str(entry.get("target_unit_name") or ""),
                notes=entry.get("notes"),
                created_by=str(entry.get("created_by") or username),
                created_at=created_at,
            )
        )

    sim.updated_by = username
    sim.updated_at = now
    db.commit()
    return get_simulation_detail(db, simulation_id, today=today)


def search_employees(
    query: str,
    limit: int = 30,
    today: date | None = None,
) -> dict[str, Any]:
    tokens = [tok for tok in query.strip().casefold().split() if tok]
    if not tokens or sum(len(t) for t in tokens) < 2:
        return {"employees": []}

    employees_by_nip, _ = _load_employee_index_and_unit_counts(today=today)
    matches: list[dict[str, Any]] = []
    for emp in employees_by_nip.values():
        haystack = f"{emp['nip']} {emp['name']} {emp['unit_name']}".casefold()
        if all(tok in haystack for tok in tokens):
            matches.append(
                {
                    "nip": emp["nip"],
                    "name": emp["name"],
                    "unit_name": emp["unit_name"],
                    "eselon_label": emp["eselon_label"],
                    "is_staff": emp["is_staff"],
                    "is_retiring_1y": emp["is_retiring_1y"],
                }
            )
    first_tok = tokens[0]
    matches.sort(
        key=lambda item: (
            0 if item["nip"].casefold().startswith(first_tok) else 1,
            0 if item["name"].casefold().startswith(first_tok) else 1,
            item["name"].casefold(),
        )
    )
    return {"employees": matches[: max(1, min(limit, 50))]}


def bulk_upsert_simulation_items(
    db: Session,
    simulation_id: int,
    items: list[dict[str, Any]],
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.get(AbkMutationSimulation, simulation_id)
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")
    if not items:
        raise ValueError("Daftar pegawai mutasi tidak boleh kosong.")

    employees_by_nip, _ = _load_employee_index_and_unit_counts(today=today)
    _, by_id, by_name, by_code = _build_unit_lookups(db)

    existing_by_nip = {
        row.nip: row
        for row in db.scalars(
            select(AbkMutationSimulationItem).where(
                AbkMutationSimulationItem.simulation_id == simulation_id
            )
        ).all()
    }

    now = datetime.now(timezone.utc)
    for raw_item in items:
        cleaned_nip = _clean_nip(raw_item.get("nip"))
        if not cleaned_nip:
            raise ValueError("NIP tidak boleh kosong.")

        emp = employees_by_nip.get(cleaned_nip)
        if emp is None:
            raise ValueError(f"NIP '{cleaned_nip}' tidak ditemukan di database pegawai.")

        target_unit = _resolve_target_unit(
            by_id,
            by_name,
            by_code,
            raw_item.get("target_unit_id"),
            raw_item.get("target_unit_name"),
        )
        if target_unit is None:
            raise ValueError("Unit Tujuan tidak ditemukan pada daftar Standar Unit.")
        if not bool(target_unit.get("is_active", True)):
            raise ValueError(f"Unit Tujuan '{target_unit['unit_name']}' sedang nonaktif.")

        if emp["unit_name"].casefold() == target_unit["unit_name"].casefold():
            raise ValueError(
                f"Pegawai '{emp['name']}' sudah berada di unit tujuan '{target_unit['unit_name']}'."
            )

        cleaned_notes = (raw_item.get("notes") or "").strip() or None
        existing = existing_by_nip.get(cleaned_nip)
        if existing is not None:
            existing.target_unit_id = int(target_unit["id"])
            existing.target_unit_name = target_unit["unit_name"]
            existing.notes = cleaned_notes
            existing.created_by = username
            existing.created_at = now
        else:
            new_row = AbkMutationSimulationItem(
                simulation_id=simulation_id,
                nip=cleaned_nip,
                target_unit_id=int(target_unit["id"]),
                target_unit_name=target_unit["unit_name"],
                notes=cleaned_notes,
                created_by=username,
                created_at=now,
            )
            db.add(new_row)
            existing_by_nip[cleaned_nip] = new_row

    sim.updated_by = username
    sim.updated_at = now
    db.commit()
    return get_simulation_detail(db, simulation_id, today=today)


def upsert_simulation_item(
    db: Session,
    simulation_id: int,
    nip: str,
    target_unit_id: int | None,
    target_unit_name: str | None,
    notes: str | None,
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    return bulk_upsert_simulation_items(
        db,
        simulation_id,
        [
            {
                "nip": nip,
                "target_unit_id": target_unit_id,
                "target_unit_name": target_unit_name,
                "notes": notes,
            }
        ],
        username,
        today=today,
    )


def delete_simulation_item(
    db: Session,
    simulation_id: int,
    item_id: int,
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.get(AbkMutationSimulation, simulation_id)
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")

    item = db.scalar(
        select(AbkMutationSimulationItem).where(
            AbkMutationSimulationItem.id == item_id,
            AbkMutationSimulationItem.simulation_id == simulation_id,
        )
    )
    if item is None:
        raise LookupError(f"Baris simulasi ID {item_id} tidak ditemukan.")

    db.delete(item)
    sim.updated_by = username
    sim.updated_at = datetime.now(timezone.utc)
    db.commit()
    return get_simulation_detail(db, simulation_id, today=today)


def export_import_template(db: Session) -> BytesIO:
    units, _, _, _ = _build_unit_lookups(db)
    active_units = [u for u in units if bool(u.get("is_active", True))]

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Simulasi Mutasi"

    headers = ["NIP", "Unit Tujuan", "Catatan"]
    ws.append(headers)
    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center")

    # Pre-format NIP column as text for first 500 rows to prevent Excel scientific notation
    for row_idx in range(2, 502):
        ws.cell(row=row_idx, column=1).number_format = "@"

    ws.column_dimensions["A"].width = 24
    ws.column_dimensions["B"].width = 44
    ws.column_dimensions["C"].width = 32
    ws.freeze_panes = "A2"

    ref_ws = wb.create_sheet("Referensi Unit Aktif")
    ref_headers = ["Unit Kerja", "Kode Unit", "Provinsi", "Kelas"]
    ref_ws.append(ref_headers)
    for col_idx in range(1, len(ref_headers) + 1):
        cell = ref_ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
    for unit in active_units:
        ref_ws.append(
            [
                unit["unit_name"],
                unit.get("kode_unit") or "",
                unit.get("provinsi") or "",
                unit.get("kelas") or unit.get("unit_type") or "",
            ]
        )
    ref_ws.column_dimensions["A"].width = 44
    ref_ws.column_dimensions["B"].width = 14
    ref_ws.column_dimensions["C"].width = 24
    ref_ws.column_dimensions["D"].width = 18
    ref_ws.freeze_panes = "A2"

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def _read_excel_rows(content: bytes, filename: str) -> list[list[Any]]:
    ext = (filename or "").lower().rsplit(".", 1)[-1] if "." in (filename or "") else ""
    if ext == "csv":
        df = pd.read_csv(BytesIO(content), dtype=str, keep_default_na=False)
        return [list(df.columns)] + df.values.tolist()
    try:
        wb = openpyxl.load_workbook(BytesIO(content), read_only=True, data_only=True)
    except Exception as exc:
        raise ValueError(
            "File Excel tidak dapat dibaca. Pastikan format file adalah .xlsx."
        ) from exc
    try:
        sheet = (
            wb["Simulasi Mutasi"]
            if "Simulasi Mutasi" in wb.sheetnames
            else wb.active
        )
        return [list(row) for row in sheet.iter_rows(values_only=True)]
    finally:
        wb.close()


def import_simulation_excel(
    db: Session,
    simulation_id: int,
    content: bytes,
    filename: str,
    mode: Literal["append", "replace"],
    username: str,
    today: date | None = None,
) -> dict[str, Any]:
    sim = db.get(AbkMutationSimulation, simulation_id)
    if sim is None:
        raise LookupError(f"Skenario simulasi ID {simulation_id} tidak ditemukan.")

    raw_rows = _read_excel_rows(content, filename)
    if len(raw_rows) < 2:
        raise ValueError("File tidak memiliki baris data untuk diimpor.")

    headers = [
        pbn_dashboard_service._normalize_column_name(col)
        for col in raw_rows[0]
    ]
    nip_idx = next(
        (i for i, h in enumerate(headers) if h in {"nip", "nip18", "nipbaru"}),
        None,
    )
    target_idx = next(
        (
            i
            for i, h in enumerate(headers)
            if h in {"unittujuan", "unitkerjatujuan", "targetunit", "unitkerja", "unit"}
        ),
        None,
    )
    notes_idx = next(
        (i for i, h in enumerate(headers) if h in {"catatan", "notes", "keterangan"}),
        None,
    )
    if nip_idx is None or target_idx is None:
        raise ValueError(
            "Header wajib tidak ditemukan. Pastikan terdapat kolom 'NIP' dan 'Unit Tujuan'."
        )

    employees_by_nip, _ = _load_employee_index_and_unit_counts(today=today)
    _, by_id, by_name, by_code = _build_unit_lookups(db)

    if mode == "replace":
        existing_rows = db.scalars(
            select(AbkMutationSimulationItem).where(
                AbkMutationSimulationItem.simulation_id == simulation_id
            )
        ).all()
        for existing in existing_rows:
            db.delete(existing)
        db.flush()

    existing_by_nip = {
        row.nip: row
        for row in db.scalars(
            select(AbkMutationSimulationItem).where(
                AbkMutationSimulationItem.simulation_id == simulation_id
            )
        ).all()
    }

    now = datetime.now(timezone.utc)
    total_rows = 0
    added_count = 0
    updated_count = 0
    skipped_count = 0
    errors: list[dict[str, Any]] = []

    for row_number, raw_row in enumerate(raw_rows[1:], start=2):
        nip_raw = raw_row[nip_idx] if nip_idx < len(raw_row) else None
        target_raw = raw_row[target_idx] if target_idx < len(raw_row) else None
        notes_raw = (
            raw_row[notes_idx]
            if notes_idx is not None and notes_idx < len(raw_row)
            else None
        )

        cleaned_nip = _clean_nip(nip_raw)
        cleaned_target = _clean_text(target_raw)
        cleaned_notes = _clean_text(notes_raw) or None

        if not cleaned_nip and not cleaned_target:
            continue

        total_rows += 1
        if not cleaned_nip:
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": None,
                    "target_unit": cleaned_target or None,
                    "reason": "NIP kosong.",
                }
            )
            continue

        if not cleaned_target:
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": cleaned_nip,
                    "target_unit": None,
                    "reason": "Unit Tujuan kosong.",
                }
            )
            continue

        emp = employees_by_nip.get(cleaned_nip)
        if emp is None:
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": cleaned_nip,
                    "target_unit": cleaned_target,
                    "reason": "NIP tidak ditemukan pada data pegawai.",
                }
            )
            continue

        target_unit = _resolve_target_unit(
            by_id, by_name, by_code, None, cleaned_target
        )
        if target_unit is None:
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": cleaned_nip,
                    "target_unit": cleaned_target,
                    "reason": "Unit Tujuan tidak cocok dengan daftar Standar Unit.",
                }
            )
            continue

        if not bool(target_unit.get("is_active", True)):
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": cleaned_nip,
                    "target_unit": target_unit["unit_name"],
                    "reason": "Unit Tujuan sedang nonaktif.",
                }
            )
            continue

        if emp["unit_name"].casefold() == target_unit["unit_name"].casefold():
            skipped_count += 1
            errors.append(
                {
                    "row_number": row_number,
                    "nip": cleaned_nip,
                    "target_unit": target_unit["unit_name"],
                    "reason": "Unit Tujuan sama dengan unit pegawai saat ini.",
                }
            )
            continue

        existing_item = existing_by_nip.get(cleaned_nip)
        if existing_item is not None:
            existing_item.target_unit_id = int(target_unit["id"])
            existing_item.target_unit_name = target_unit["unit_name"]
            existing_item.notes = cleaned_notes
            existing_item.created_by = username
            existing_item.created_at = now
            updated_count += 1
        else:
            new_item = AbkMutationSimulationItem(
                simulation_id=simulation_id,
                nip=cleaned_nip,
                target_unit_id=int(target_unit["id"]),
                target_unit_name=target_unit["unit_name"],
                notes=cleaned_notes,
                created_by=username,
                created_at=now,
            )
            db.add(new_item)
            existing_by_nip[cleaned_nip] = new_item
            added_count += 1

    sim.updated_by = username
    sim.updated_at = now
    db.commit()

    return {
        "mode": mode,
        "total_rows": total_rows,
        "added_count": added_count,
        "updated_count": updated_count,
        "skipped_count": skipped_count,
        "errors": errors,
        "simulation": get_simulation_detail(db, simulation_id, today=today),
    }
