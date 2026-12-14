import logging
from threading import Lock
from time import monotonic

import pandas as pd
from sqlalchemy.exc import SQLAlchemyError

from app.history_db import engine
from app.storage.dataset_store import DatasetStore


logger = logging.getLogger(__name__)

_CACHE_TTL_SECONDS = 300.0
_CACHE_LOCK = Lock()
_CACHED_SOURCE: pd.DataFrame | None = None
_CACHED_AT: float = 0.0
_SOURCE_GENERATION = 0


def get_source_generation() -> int:
    """Monotonic token that changes whenever the cached source is replaced."""

    return _SOURCE_GENERATION


def _mark_source_changed() -> None:
    global _SOURCE_GENERATION
    _SOURCE_GENERATION += 1


def invalidate_pbnopen_source_cache() -> None:
    global _CACHED_SOURCE, _CACHED_AT
    with _CACHE_LOCK:
        _CACHED_SOURCE = None
        _CACHED_AT = 0.0
        _mark_source_changed()


def load_dataset_sheet(
    dataset_id: str,
    sheet_name: str | None,
) -> tuple[pd.DataFrame, str]:
    sheets = DatasetStore.get(dataset_id)
    if sheets is None:
        raise KeyError(f"Dataset '{dataset_id}' not found. Please upload a file first.")
    if sheet_name is None:
        sheet_name = next(iter(sheets))
    if sheet_name not in sheets:
        raise KeyError(f"Sheet '{sheet_name}' not found.")
    return sheets[sheet_name], sheet_name


def load_pbnopen_source() -> pd.DataFrame:
    global _CACHED_SOURCE, _CACHED_AT
    now = monotonic()
    with _CACHE_LOCK:
        if _CACHED_SOURCE is not None and (now - _CACHED_AT) < _CACHE_TTL_SECONDS:
            return _CACHED_SOURCE.copy(deep=False)
    try:
        loaded = pd.read_sql_table("fetch_pbnopen", engine, schema="pbncleaner")
    except (SQLAlchemyError, ValueError) as exc:
        logger.error(
            "Unable to read pbncleaner.fetch_pbnopen (error_type=%s).",
            type(exc).__name__,
        )
        raise RuntimeError(
            "Could not read database table 'pbncleaner.fetch_pbnopen'. "
            "Check database connectivity and table availability."
        ) from exc
    with _CACHE_LOCK:
        _CACHED_SOURCE = loaded
        _CACHED_AT = monotonic()
        _mark_source_changed()
    return loaded.copy(deep=False)
