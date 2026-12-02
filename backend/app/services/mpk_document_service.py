from datetime import date, datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.mpk_document import MpkDocument
from app.models.auth import User
from app.services.auth_service import hash_password, verify_password
from app.services.mpk_security import decrypt_document_url, encrypt_document_url
from app.schemas.mpk_document import (
    MPK_FIXED_CLUSTERS,
    MpkDocumentFields,
    MpkDocumentList,
    MpkDocumentRead,
    MpkDocumentVersionCreate,
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _root_id(record: MpkDocument) -> int:
    return record.base_document_id or record.id


def _group_records(db: Session, root_id: int) -> list[MpkDocument]:
    return list(
        db.scalars(
            select(MpkDocument)
            .where(
                (MpkDocument.id == root_id)
                | (MpkDocument.base_document_id == root_id)
            )
            .order_by(MpkDocument.version_number.asc(), MpkDocument.id.asc())
        ).all()
    )


def get_record(db: Session, document_id: int) -> MpkDocument:
    record = db.get(MpkDocument, document_id)
    if record is None:
        raise KeyError(f"Document record '{document_id}' was not found.")
    return record


def get_root_record(db: Session, document_id: int) -> MpkDocument:
    record = get_record(db, document_id)
    root_id = _root_id(record)
    root = db.get(MpkDocument, root_id)
    if root is None:
        raise KeyError(f"Base document '{root_id}' was not found.")
    return root


def _cluster_display(record: MpkDocument) -> str:
    if record.cluster == "Other":
        return record.custom_cluster or "Other"
    return record.cluster


def _authorize_mutation(record: MpkDocument, password: str | None) -> None:
    if not record.high_security_encryption:
        return
    if not record.document_password_hash:
        raise ValueError("High Security Encryption is enabled without a password.")
    if not password or not verify_password(password, record.document_password_hash):
        raise PermissionError("Password salah.")


def record_to_read(
    db: Session,
    record: MpkDocument,
    *,
    duplicate_warning: bool = False,
) -> MpkDocumentRead:
    root_id = _root_id(record)
    root = db.get(MpkDocument, root_id)
    is_archived = bool(root.is_archived if root is not None else record.is_archived)
    return MpkDocumentRead(
        id=record.id,
        base_document_id=record.base_document_id,
        root_document_id=root_id,
        name=record.name,
        description=record.description,
        cluster=record.cluster,
        custom_cluster=record.custom_cluster,
        cluster_display=_cluster_display(record),
        document_url="" if record.high_security_encryption else record.document_url,
        has_document_password=bool(record.document_password_hash),
        high_security_encryption=record.high_security_encryption,
        last_updated=record.last_updated,
        version_number=record.version_number,
        version_label=f"v{record.version_number}",
        status="Archived" if is_archived else "Active",
        created_by_user=record.created_by_user,
        created_by_name=record.created_by_name,
        updated_by_user=record.updated_by_user,
        updated_by_name=record.updated_by_name,
        created_at=record.created_at,
        updated_at=record.updated_at,
        duplicate_warning=duplicate_warning,
    )


def _has_duplicate_name(db: Session, name: str) -> bool:
    normalized = name.strip().casefold()
    roots = db.scalars(
        select(MpkDocument).where(MpkDocument.base_document_id.is_(None))
    ).all()
    return any(record.name.strip().casefold() == normalized for record in roots)


def create_document(
    db: Session,
    fields: MpkDocumentFields,
    user: User,
) -> tuple[MpkDocument, bool]:
    duplicate_warning = _has_duplicate_name(db, fields.name)
    now = _utc_now()
    if fields.high_security_encryption:
        if not fields.document_password:
            raise ValueError(
                "Password is required for High Security Encryption."
            )
        if fields.document_password != fields.document_password_confirm:
            raise ValueError("Password and Confirm Password must match.")
        password_hash_value = hash_password(fields.document_password)
        stored_document_url = encrypt_document_url(fields.document_url)
    else:
        password_hash_value = None
        stored_document_url = fields.document_url
    record = MpkDocument(
        base_document_id=None,
        name=fields.name,
        description=fields.description,
        cluster=fields.cluster,
        custom_cluster=fields.custom_cluster,
        document_url=stored_document_url,
        document_password_hash=password_hash_value,
        high_security_encryption=fields.high_security_encryption,
        last_updated=fields.last_updated,
        version_number=1,
        is_archived=False,
        created_by_user=user.user,
        created_by_name=user.name,
        updated_by_user=None,
        updated_by_name=None,
        created_at=now,
        updated_at=now,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record, duplicate_warning


def create_version(
    db: Session,
    request: MpkDocumentVersionCreate,
    user: User,
) -> MpkDocument:
    source = get_record(db, request.source_document_id)
    root = get_root_record(db, source.id)
    if root.is_archived:
        raise ValueError("Archived documents cannot receive a new version. Restore it first.")
    _authorize_mutation(source, request.password)

    group = _group_records(db, root.id)
    next_version = max(record.version_number for record in group) + 1
    now = _utc_now()
    if source.high_security_encryption:
        stored_document_url = encrypt_document_url(request.document_url)
    else:
        stored_document_url = request.document_url
    record = MpkDocument(
        base_document_id=root.id,
        name=source.name,
        description=source.description,
        cluster=source.cluster,
        custom_cluster=source.custom_cluster,
        document_url=stored_document_url,
        document_password_hash=source.document_password_hash,
        high_security_encryption=source.high_security_encryption,
        last_updated=request.last_updated,
        version_number=next_version,
        is_archived=False,
        created_by_user=user.user,
        created_by_name=user.name,
        updated_by_user=None,
        updated_by_name=None,
        created_at=now,
        updated_at=now,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_document(
    db: Session,
    document_id: int,
    fields: MpkDocumentFields,
    user: User,
) -> MpkDocument:
    record = get_record(db, document_id)
    root = get_root_record(db, document_id)
    if root.is_archived:
        raise ValueError("Archived documents must be restored before they can be edited.")
    _authorize_mutation(record, getattr(fields, "current_password", None))
    group = _group_records(db, root.id)
    existing_high_security = record.high_security_encryption

    if fields.high_security_encryption:
        if existing_high_security:
            password_hash_value = record.document_password_hash
            if fields.document_password:
                if fields.document_password != fields.document_password_confirm:
                    raise ValueError("Password and Confirm Password must match.")
                password_hash_value = hash_password(fields.document_password)
            if password_hash_value is None:
                raise ValueError("High Security Encryption requires a password hash.")
        else:
            if not fields.document_password or not fields.document_password_confirm:
                raise ValueError("Password and Confirm Password are required.")
            if fields.document_password != fields.document_password_confirm:
                raise ValueError("Password and Confirm Password must match.")
            password_hash_value = hash_password(fields.document_password)

        selected_url = fields.document_url.strip()
        for item in group:
            item.high_security_encryption = True
            item.document_password_hash = password_hash_value
            if item.id == record.id:
                if selected_url:
                    item.document_url = encrypt_document_url(selected_url)
                elif item.document_url.startswith("fernet:v1:"):
                    item.document_url = item.document_url
                else:
                    item.document_url = encrypt_document_url(item.document_url)
            elif item.document_url.startswith("fernet:v1:"):
                item.document_url = item.document_url
            else:
                item.document_url = encrypt_document_url(item.document_url)
        stored_document_url = record.document_url
        password_hash_value = password_hash_value
    else:
        password_hash_value = None
        for item in group:
            if item.document_url.startswith("fernet:v1:"):
                item.document_url = decrypt_document_url(item.document_url)
            item.high_security_encryption = False
            item.document_password_hash = None
        if fields.document_url.strip():
            record.document_url = fields.document_url.strip()
        stored_document_url = record.document_url

    record.name = fields.name
    record.description = fields.description
    record.cluster = fields.cluster
    record.custom_cluster = fields.custom_cluster
    record.document_url = stored_document_url
    record.document_password_hash = password_hash_value
    record.high_security_encryption = fields.high_security_encryption
    record.last_updated = fields.last_updated
    record.updated_by_user = user.user
    record.updated_by_name = user.name
    record.updated_at = _utc_now()
    db.commit()
    db.refresh(record)
    return record


def delete_version(db: Session, document_id: int, password: str | None = None) -> None:
    record = get_record(db, document_id)
    root = get_root_record(db, document_id)
    _authorize_mutation(record, password)

    if record.base_document_id is None:
        surviving = [
            item
            for item in _group_records(db, root.id)
            if item.id != record.id
        ]
        if surviving:
            promoted = surviving[0]
            promoted.base_document_id = None
            promoted.version_number = 1
            promoted.is_archived = root.is_archived
            db.flush()

            promoted_root_id = promoted.id
            for item in surviving:
                if item.id == promoted.id:
                    continue
                item.base_document_id = promoted_root_id
            db.flush()

            remaining = sorted(
                [item for item in surviving if item.id != promoted.id],
                key=lambda item: (item.version_number, item.id),
            )
            for index, item in enumerate(remaining, start=2):
                item.version_number = index

        db.delete(record)
        db.commit()
        return

    db.delete(record)
    db.flush()

    remaining = _group_records(db, root.id)
    remaining = [item for item in remaining if item.id != record.id]
    remaining.sort(key=lambda item: (item.version_number, item.id))
    for index, item in enumerate(remaining, start=1):
        item.version_number = index
    db.commit()


def archive_document(
    db: Session,
    document_id: int,
    password: str | None = None,
) -> MpkDocument:
    root = get_root_record(db, document_id)
    _authorize_mutation(root, password)
    for record in _group_records(db, root.id):
        record.is_archived = True
    db.commit()
    db.refresh(root)
    return root


def restore_document(
    db: Session,
    document_id: int,
    password: str | None = None,
) -> MpkDocument:
    root = get_root_record(db, document_id)
    _authorize_mutation(root, password)
    for record in _group_records(db, root.id):
        record.is_archived = False
    db.commit()
    db.refresh(root)
    return root


def open_document(db: Session, document_id: int, password: str | None) -> str:
    record = get_record(db, document_id)
    root = get_root_record(db, document_id)
    if root.is_archived:
        raise ValueError("Archived documents cannot be opened.")
    if not record.high_security_encryption:
        return record.document_url
    if not record.document_password_hash:
        raise ValueError("High Security Encryption is enabled without a password.")
    if not password or not verify_password(password, record.document_password_hash):
        raise PermissionError("Password salah.")
    return decrypt_document_url(record.document_url)


def refresh_document(
    db: Session,
    document_id: int,
    password: str | None = None,
) -> MpkDocument:
    record = get_record(db, document_id)
    root = get_root_record(db, document_id)
    if root.is_archived:
        raise ValueError("Archived documents cannot be updated.")
    _authorize_mutation(record, password)
    record.last_updated = date.today()
    record.updated_at = _utc_now()
    db.commit()
    db.refresh(record)
    return record


def permanently_delete_document(
    db: Session,
    document_id: int,
    password: str | None = None,
) -> None:
    root = get_root_record(db, document_id)
    _authorize_mutation(root, password)
    if not root.is_archived:
        raise ValueError("Only archived documents can be permanently deleted.")

    group = _group_records(db, root.id)
    for record in group:
        if record.id != root.id:
            db.delete(record)
    db.flush()
    db.delete(root)
    db.commit()


def list_documents(
    db: Session,
    *,
    search: str = "",
    cluster: str = "",
    status: str = "active",
    page: int = 1,
    page_size: int = 50,
) -> MpkDocumentList:
    safe_page = max(page, 1)
    safe_page_size = max(1, min(page_size, 200))
    query = select(MpkDocument)

    records = list(db.scalars(query).all())
    normalized_search = search.strip().casefold()
    normalized_cluster = cluster.strip()

    filtered: list[MpkDocument] = []
    for record in records:
        root_id = _root_id(record)
        root = db.get(MpkDocument, root_id)
        is_archived = bool(root.is_archived if root is not None else record.is_archived)
        if status == "active" and is_archived:
            continue
        if status == "archived" and not is_archived:
            continue
        if normalized_cluster:
            matches_fixed = record.cluster == normalized_cluster
            matches_custom = (
                record.cluster == "Other"
                and (record.custom_cluster or "").strip().casefold()
                == normalized_cluster.casefold()
            )
            if not matches_fixed and not matches_custom:
                continue
        if normalized_search:
            haystack = " ".join(
                [
                    record.name,
                    record.description or "",
                    _cluster_display(record),
                    record.document_url,
                ]
            ).casefold()
            if normalized_search not in haystack:
                continue
        filtered.append(record)

    filtered.sort(
        key=lambda record: (
            _cluster_display(record).casefold(),
            record.name.casefold(),
            record.version_number,
            record.id,
        )
    )
    total = len(filtered)
    start = (safe_page - 1) * safe_page_size
    page_records = filtered[start : start + safe_page_size]

    custom_clusters = sorted(
        {
            record.custom_cluster.strip()
            for record in records
            if record.cluster == "Other"
            and record.custom_cluster
            and record.custom_cluster.strip()
        },
        key=str.casefold,
    )
    return MpkDocumentList(
        records=[
            record_to_read(db, record)
            for record in page_records
        ],
        total=total,
        page=safe_page,
        page_size=safe_page_size,
        fixed_clusters=list(MPK_FIXED_CLUSTERS),
        custom_clusters=custom_clusters,
    )
