from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.api.auth import get_current_user
from app.api.menu_access import require_menu_access
from app.models.auth import User
from app.schemas.pdf_summary import PdfSummaryResponse
from app.services import pdf_summary_service


router = APIRouter(
    prefix="/pdf-summary",
    tags=["pdf summary"],
    dependencies=[Depends(require_menu_access("summary-pdf-groq"))],
)


@router.post("/summarize", response_model=PdfSummaryResponse)
async def summarize_pdf(
    file: UploadFile = File(...),
    instruction: str = Form(
        default="Ringkas dokumen ini untuk kebutuhan kerja operasional.",
        max_length=2000,
    ),
    _: User = Depends(get_current_user),
) -> PdfSummaryResponse:
    filename = file.filename or ""
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    content = await file.read(pdf_summary_service.MAX_PDF_SIZE + 1)
    await file.close()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")
    if len(content) > pdf_summary_service.MAX_PDF_SIZE:
        raise HTTPException(
            status_code=413,
            detail="The PDF exceeds the 25 MB limit.",
        )

    try:
        summary, page_count, extracted_char_count, chunk_count = (
            await pdf_summary_service.summarize_pdf(
                content,
                instruction,
            )
        )
    except pdf_summary_service.PdfSummaryServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc

    return PdfSummaryResponse(
        filename=filename,
        page_count=page_count,
        extracted_char_count=extracted_char_count,
        chunk_count=chunk_count,
        summary=summary,
    )
