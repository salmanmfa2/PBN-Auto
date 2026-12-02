from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.schemas.mpk_document import (
    MpkDocumentCreate,
    MpkDocumentList,
    MpkDocumentRead,
    MpkDocumentOpenRequest,
    MpkDocumentOpenResponse,
    MpkDocumentUpdate,
    MpkDocumentVersionCreate,
)
from app.services import mpk_document_service


router = APIRouter(
    prefix="/mpk-documents",
    tags=["Bahan Pendukung MPK"],
    dependencies=[Depends(require_menu_access("progress-bahan"))],
)


@router.get("", response_model=MpkDocumentList)
def get_documents(
    search: str = "",
    cluster: str = "",
    status: str = Query(default="active", pattern="^(active|archived|all)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    history_db: Session = Depends(get_history_db),
):
    return mpk_document_service.list_documents(
        history_db,
        search=search,
        cluster=cluster,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=MpkDocumentRead, status_code=201)
def create_document(
    request: MpkDocumentCreate,
    user: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    record, duplicate_warning = mpk_document_service.create_document(
        history_db,
        request,
        user,
    )
    return mpk_document_service.record_to_read(
        history_db,
        record,
        duplicate_warning=duplicate_warning,
    )


@router.post("/versions", response_model=MpkDocumentRead, status_code=201)
def create_version(
    request: MpkDocumentVersionCreate,
    user: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        record = mpk_document_service.create_version(history_db, request, user)
        return mpk_document_service.record_to_read(history_db, record)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.put("/{document_id}", response_model=MpkDocumentRead)
def update_document(
    document_id: int,
    request: MpkDocumentUpdate,
    user: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        record = mpk_document_service.update_document(
            history_db,
            document_id,
            request,
            user,
        )
        return mpk_document_service.record_to_read(history_db, record)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/{document_id}/archive", response_model=MpkDocumentRead)
def archive_document(
    document_id: int,
    request: MpkDocumentOpenRequest | None = None,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        root = mpk_document_service.archive_document(
            history_db,
            document_id,
            request.password if request else None,
        )
        return mpk_document_service.record_to_read(history_db, root)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/{document_id}/restore", response_model=MpkDocumentRead)
def restore_document(
    document_id: int,
    request: MpkDocumentOpenRequest | None = None,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        root = mpk_document_service.restore_document(
            history_db,
            document_id,
            request.password if request else None,
        )
        return mpk_document_service.record_to_read(history_db, root)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/{document_id}/open", response_model=MpkDocumentOpenResponse)
def open_document(
    document_id: int,
    request: MpkDocumentOpenRequest,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        document_url = mpk_document_service.open_document(
            history_db,
            document_id,
            request.password,
        )
        return MpkDocumentOpenResponse(document_url=document_url)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except (ValueError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/{document_id}/refresh", response_model=MpkDocumentRead)
def refresh_document(
    document_id: int,
    request: MpkDocumentOpenRequest | None = None,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        record = mpk_document_service.refresh_document(
            history_db,
            document_id,
            request.password if request else None,
        )
        return mpk_document_service.record_to_read(history_db, record)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.delete("/{document_id}", status_code=204)
def delete_version(
    document_id: int,
    request: MpkDocumentOpenRequest | None = None,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        mpk_document_service.delete_version(
            history_db,
            document_id,
            request.password if request else None,
        )
        return Response(status_code=204)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.delete("/{document_id}/permanent", status_code=204)
def permanently_delete_document(
    document_id: int,
    request: MpkDocumentOpenRequest | None = None,
    _: User = Depends(get_current_user),
    history_db: Session = Depends(get_history_db),
):
    try:
        mpk_document_service.permanently_delete_document(
            history_db,
            document_id,
            request.password if request else None,
        )
        return Response(status_code=204)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
