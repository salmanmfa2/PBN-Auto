from pydantic import BaseModel, Field


class PdfSummaryResponse(BaseModel):
    filename: str
    page_count: int
    extracted_char_count: int
    chunk_count: int
    summary: str
