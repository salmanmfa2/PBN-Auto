import asyncio
import os
import re
from io import BytesIO

from groq import APIConnectionError, APIStatusError, APITimeoutError, Groq
from pypdf import PdfReader


MAX_PDF_SIZE = 25 * 1024 * 1024
MAX_PDF_PAGES = 300
MAX_EXTRACTED_CHARS = 120_000
CHUNK_CHARS = 20_000
REQUEST_TIMEOUT_SECONDS = 120
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"


class PdfSummaryServiceError(Exception):
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        super().__init__(message)


def _normalize_text(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[^\S\r\n]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _normalize_summary_markdown(text: str) -> str:
    text = text.strip()
    fenced = re.fullmatch(
        r"```(?:markdown|md)?\s*\n?(.*?)\n?```",
        text,
        flags=re.DOTALL | re.IGNORECASE,
    )
    if fenced:
        text = fenced.group(1).strip()
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]+\n", "\n", text)
    return text.strip()


def _chunk_text(text: str) -> list[str]:
    if len(text) <= CHUNK_CHARS:
        return [text]

    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = min(start + CHUNK_CHARS, len(text))
        if end < len(text):
            boundary = text.rfind("\n\n", start, end)
            if boundary <= start:
                boundary = text.rfind(". ", start, end)
            if boundary > start:
                end = boundary + 1
        chunks.append(text[start:end].strip())
        start = end
    return [chunk for chunk in chunks if chunk]


def extract_pdf_text(content: bytes) -> tuple[str, int]:
    try:
        reader = PdfReader(BytesIO(content))
    except Exception as exc:
        raise PdfSummaryServiceError(422, "The PDF could not be read.") from exc

    page_count = len(reader.pages)
    if page_count == 0:
        raise PdfSummaryServiceError(422, "The PDF does not contain any pages.")
    if page_count > MAX_PDF_PAGES:
        raise PdfSummaryServiceError(
            413,
            f"The PDF exceeds the {MAX_PDF_PAGES}-page limit.",
        )

    parts: list[str] = []
    failed_pages = 0
    for page_number, page in enumerate(reader.pages, start=1):
        try:
            page_text = page.extract_text() or ""
        except Exception:
            failed_pages += 1
            continue
        page_text = _normalize_text(page_text)
        if page_text:
            parts.append(f"[PAGE {page_number}]\n{page_text}")

    text = _normalize_text("\n\n".join(parts))
    if not text:
        raise PdfSummaryServiceError(
            422,
            "No selectable text was found. Scanned or image-only PDFs require OCR.",
        )
    if len(text) > MAX_EXTRACTED_CHARS:
        raise PdfSummaryServiceError(
            413,
            f"The extracted text exceeds the {MAX_EXTRACTED_CHARS:,}-character limit.",
        )
    if failed_pages == page_count:
        raise PdfSummaryServiceError(
            422,
            "Text could not be extracted from the PDF.",
        )
    return text, page_count


def _create_summary(text: str, instruction: str) -> tuple[str, int]:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise PdfSummaryServiceError(
            503,
            "Groq is not configured on the server.",
        )

    model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip()
    if not model:
        raise PdfSummaryServiceError(
            503,
            "The Groq model is not configured on the server.",
        )

    client = Groq(
        api_key=api_key,
        timeout=REQUEST_TIMEOUT_SECONDS,
        max_retries=1,
    )
    chunks = _chunk_text(text)

    try:
        if len(chunks) == 1:
            completion = client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You summarize document text accurately. Preserve factual details, "
                            "important names, dates, numbers, obligations, and conclusions. "
                            "Respond in clean Markdown. Use a consistent heading hierarchy, "
                            "bullets for key points, and tables only when a table is genuinely "
                            "clearer. Do not wrap the full response in a code fence or use decorative "
                            "separators. Do not invent information that is absent."
                        ),
                    },
                    {
                        "role": "user",
                        "content": (
                            f"{instruction.strip()}\n\n"
                            "Return a concise but complete Indonesian-language summary with "
                            "these sections: Executive Summary, Key Points, Important Details, "
                            "Conclusions, and Actions or Follow-ups. "
                            "Use the source language for proper names and document terms.\n\n"
                            f"DOCUMENT TEXT:\n{text}"
                        ),
                    },
                ],
                max_completion_tokens=2_000,
                temperature=0.2,
            )
            answer = completion.choices[0].message.content if completion.choices else None
            if not isinstance(answer, str) or not answer.strip():
                raise PdfSummaryServiceError(
                    502,
                    "Groq returned an empty summary.",
                )
            return _normalize_summary_markdown(answer), len(chunks)

        chunk_summaries: list[str] = []
        for index, chunk in enumerate(chunks, start=1):
            completion = client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You extract factual information from one chunk of a larger document. "
                            "Do not add information, interpretation, or facts outside the chunk."
                        ),
                    },
                    {
                        "role": "user",
                        "content": (
                            f"Summarize chunk {index} of {len(chunks)}. Preserve names, "
                            "dates, numbers, decisions, obligations, and conclusions.\n\n"
                            f"DOCUMENT CHUNK:\n{chunk}"
                        ),
                    },
                ],
                max_completion_tokens=1_200,
                temperature=0.2,
            )
            answer = completion.choices[0].message.content if completion.choices else None
            if not isinstance(answer, str) or not answer.strip():
                raise PdfSummaryServiceError(
                    502,
                    f"Groq returned an empty summary for chunk {index}.",
                )
            chunk_summaries.append(_normalize_summary_markdown(answer))

        completion = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You combine factual chunk summaries into one accurate document summary. "
                        "Remove repetition and contradictions, preserve important details, "
                        "use a clean Markdown hierarchy, and do not invent facts."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"{instruction.strip()}\n\n"
                        "Combine the chunk summaries below into an Indonesian-language Markdown "
                        "summary with these sections: Executive Summary, Key Points, "
                        "Important Details, Conclusions, and Actions or Follow-ups.\n\n"
                        f"CHUNK SUMMARIES:\n\n"
                        + "\n\n".join(
                            f"[CHUNK {index}]\n{summary}"
                            for index, summary in enumerate(chunk_summaries, start=1)
                        )
                    ),
                },
            ],
            max_completion_tokens=2_000,
            temperature=0.2,
        )
        answer = completion.choices[0].message.content if completion.choices else None
        if not isinstance(answer, str) or not answer.strip():
            raise PdfSummaryServiceError(
                502,
                "Groq returned an empty final summary.",
            )
        return _normalize_summary_markdown(answer), len(chunks)
    except PdfSummaryServiceError:
        raise
    except APIStatusError as exc:
        if exc.status_code == 401:
            raise PdfSummaryServiceError(
                503,
                "Groq rejected the server API key.",
            ) from exc
        if exc.status_code == 429:
            raise PdfSummaryServiceError(
                429,
                "Groq is busy or its request quota was reached. Try again shortly.",
            ) from exc
        raise PdfSummaryServiceError(
            502,
            f"Groq returned an error (HTTP {exc.status_code}).",
        ) from exc
    except (APIConnectionError, APITimeoutError) as exc:
        raise PdfSummaryServiceError(
            502,
            "Could not reach Groq. Please try again.",
        ) from exc


async def summarize_pdf(content: bytes, instruction: str) -> tuple[str, int, int, int]:
    text, page_count = await asyncio.to_thread(extract_pdf_text, content)
    summary, chunk_count = await asyncio.to_thread(
        _create_summary,
        text,
        instruction,
    )
    return summary, page_count, len(text), chunk_count
