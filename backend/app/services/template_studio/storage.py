"""Safe local template storage, atomic writes, and active/default resolution."""

from dataclasses import dataclass
import logging
import os
from pathlib import Path, PurePosixPath
import re
from typing import Literal
from uuid import uuid4

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.history_db import SessionLocal
from app.models.template_version import TemplateVersion
from app.services.template_studio.registry import (
    BACKEND_DIR,
    BUNDLED_TEMPLATES_ROOT,
    get_slot_spec,
)


logger = logging.getLogger(__name__)

DEFAULT_TEMPLATE_STORAGE_ROOT = (BACKEND_DIR / "local-data" / "templates").resolve()
_SHA256_PREFIX_RE = re.compile(r"^[0-9a-fA-F]{12,64}$")
_ACTIVE_VALIDATION_STATUSES = ("valid", "warning")


@dataclass(frozen=True)
class ResolvedTemplate:
    slot_key: str
    path: Path
    source: Literal["custom", "bundled_default"]
    version_id: int | None = None
    version_number: int | None = None


def _is_within_directory(candidate: Path, directory: Path) -> bool:
    return candidate == directory or directory in candidate.parents


def get_template_storage_root() -> Path:
    raw_root = os.getenv("TEMPLATE_STORAGE_ROOT", "").strip()
    root = Path(raw_root).resolve() if raw_root else DEFAULT_TEMPLATE_STORAGE_ROOT
    if _is_within_directory(root, BUNDLED_TEMPLATES_ROOT):
        raise ValueError(
            "TEMPLATE_STORAGE_ROOT must not point inside git-tracked backend/templates."
        )
    return root


def is_storage_configured() -> bool:
    try:
        get_template_storage_root()
    except (OSError, ValueError):
        return False
    return True


def resolve_template_storage_path(relative_path: str | Path) -> Path:
    raw_value = str(relative_path).strip().replace("\\", "/")
    if not raw_value:
        raise ValueError("Template storage path must not be empty.")
    if "\x00" in raw_value or ":" in raw_value or raw_value.startswith("/"):
        raise ValueError("Template storage path must be a safe relative path.")

    posix_path = PurePosixPath(raw_value)
    if posix_path.is_absolute() or ".." in posix_path.parts:
        raise ValueError("Template storage path must not traverse directories.")

    root = get_template_storage_root()
    candidate = (root / Path(*posix_path.parts)).resolve()
    if candidate == root or root not in candidate.parents:
        raise ValueError("Template storage path is outside TEMPLATE_STORAGE_ROOT.")
    if _is_within_directory(candidate, BUNDLED_TEMPLATES_ROOT):
        raise ValueError("Template storage path must not target bundled templates.")
    return candidate


def build_stored_relative_path(
    slot_key: str,
    version_number: int,
    sha256: str,
    file_format: str | None = None,
) -> str:
    spec = get_slot_spec(slot_key)
    if version_number < 1:
        raise ValueError("Template version_number must be at least 1.")
    if not _SHA256_PREFIX_RE.fullmatch(sha256):
        raise ValueError("Template sha256 must be a valid hex digest.")
    normalized_format = (file_format or spec.file_format).strip().lower().lstrip(".")
    if normalized_format != spec.file_format:
        raise ValueError(
            f"Format '.{normalized_format}' does not match slot '{slot_key}' "
            f"(expected '.{spec.file_format}')."
        )
    return f"{spec.slot_key}/v{version_number}_{sha256[:12].lower()}.{spec.file_format}"


def write_template_bytes(
    slot_key: str,
    version_number: int,
    sha256: str,
    content: bytes,
    file_format: str | None = None,
) -> str:
    relative_path = build_stored_relative_path(
        slot_key=slot_key,
        version_number=version_number,
        sha256=sha256,
        file_format=file_format,
    )
    target = resolve_template_storage_path(relative_path)
    target.parent.mkdir(parents=True, exist_ok=True)

    tmp_path = target.parent / f"{target.name}.tmp.{uuid4().hex}"
    try:
        with open(tmp_path, "wb") as handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, target)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise
    return relative_path


def read_template_file(relative_path: str) -> bytes:
    target = resolve_template_storage_path(relative_path)
    if not target.is_file():
        raise FileNotFoundError(f"Stored template file not found: {relative_path}")
    return target.read_bytes()


def delete_template_file(relative_path: str) -> None:
    try:
        target = resolve_template_storage_path(relative_path)
        target.unlink(missing_ok=True)
    except (OSError, ValueError):
        return None


def get_bundled_default_path(slot_key: str) -> Path:
    spec = get_slot_spec(slot_key)
    return spec.bundled_default_path


def _query_active_version(
    slot_key: str,
    db: Session | None,
) -> TemplateVersion | None:
    own_session = db is None
    session = SessionLocal() if own_session else db
    try:
        return (
            session.query(TemplateVersion)
            .filter(
                TemplateVersion.slot_key == slot_key,
                TemplateVersion.is_active.is_(True),
                TemplateVersion.is_deleted.is_(False),
                TemplateVersion.validation_status.in_(_ACTIVE_VALIDATION_STATUSES),
            )
            .order_by(TemplateVersion.version_number.desc())
            .first()
        )
    except SQLAlchemyError as exc:
        logger.warning(
            "Unable to query active template version for slot '%s'; "
            "falling back to bundled default. Error: %s",
            slot_key,
            exc,
        )
        return None
    finally:
        if own_session:
            session.close()


def resolve_template(
    slot_key: str,
    db: Session | None = None,
) -> ResolvedTemplate:
    spec = get_slot_spec(slot_key)
    bundled_default = spec.bundled_default_path

    active_version = _query_active_version(slot_key, db)
    if active_version is not None:
        try:
            stored_path = resolve_template_storage_path(active_version.stored_path)
            if stored_path.is_file() and os.access(stored_path, os.R_OK):
                return ResolvedTemplate(
                    slot_key=slot_key,
                    path=stored_path,
                    source="custom",
                    version_id=active_version.id,
                    version_number=active_version.version_number,
                )
            logger.warning(
                "Active template missing or unreadable on disk; falling back to "
                "bundled default (slot_key=%s, version_id=%s, stored_path=%s).",
                slot_key,
                active_version.id,
                active_version.stored_path,
            )
        except (OSError, ValueError) as exc:
            logger.warning(
                "Active template path invalid; falling back to bundled default "
                "(slot_key=%s, version_id=%s, error=%s).",
                slot_key,
                active_version.id,
                exc,
            )

    if not bundled_default.is_file():
        raise FileNotFoundError(
            f"Bundled default template not found for slot '{slot_key}': {bundled_default}"
        )

    return ResolvedTemplate(
        slot_key=slot_key,
        path=bundled_default,
        source="bundled_default",
        version_id=None,
        version_number=None,
    )
