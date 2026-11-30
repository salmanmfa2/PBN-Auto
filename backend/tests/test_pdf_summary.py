import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.services import pdf_summary_service


class PdfSummaryServiceTests(unittest.TestCase):
    def test_normalize_summary_removes_outer_code_fence(self) -> None:
        content = "```markdown\n## Ringkasan\n\n- Fakta pertama\n```\n"

        normalized = pdf_summary_service._normalize_summary_markdown(content)

        self.assertEqual(normalized, "## Ringkasan\n\n- Fakta pertama")

    def test_chunk_text_returns_bounded_chunks(self) -> None:
        text = ("A factual document paragraph.\n\n" * 1500).strip()

        chunks = pdf_summary_service._chunk_text(text)

        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(chunk for chunk in chunks))
        self.assertTrue(all(len(chunk) <= pdf_summary_service.CHUNK_CHARS + 100 for chunk in chunks))

    def test_extract_pdf_text_returns_page_text(self) -> None:
        pages = [
            SimpleNamespace(extract_text=lambda: "First page contains a decision."),
            SimpleNamespace(extract_text=lambda: "Second page contains a date."),
        ]
        reader = SimpleNamespace(pages=pages)

        with patch.object(
            pdf_summary_service,
            "PdfReader",
            return_value=reader,
        ):
            text, page_count = pdf_summary_service.extract_pdf_text(b"%PDF-fake")

        self.assertEqual(page_count, 2)
        self.assertIn("[PAGE 1]", text)
        self.assertIn("First page contains a decision.", text)
        self.assertIn("[PAGE 2]", text)

    def test_extract_pdf_text_rejects_image_only_pdf(self) -> None:
        reader = SimpleNamespace(
            pages=[SimpleNamespace(extract_text=lambda: "")]
        )

        with patch.object(
            pdf_summary_service,
            "PdfReader",
            return_value=reader,
        ):
            with self.assertRaisesRegex(
                pdf_summary_service.PdfSummaryServiceError,
                "No selectable text",
            ):
                pdf_summary_service.extract_pdf_text(b"%PDF-fake")

    @patch.dict(
        "os.environ",
        {"GROQ_API_KEY": "test-key", "GROQ_MODEL": "test-model"},
        clear=True,
    )
    def test_create_summary_returns_model_answer(self) -> None:
        completion = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(content="## Summary\n\nAccurate result")
                )
            ]
        )
        groq_client = SimpleNamespace(
            chat=SimpleNamespace(
                completions=SimpleNamespace(create=lambda **kwargs: completion)
            )
        )

        with patch.object(
            pdf_summary_service,
            "Groq",
            return_value=groq_client,
        ):
            summary, chunk_count = pdf_summary_service._create_summary(
                "A short source text.",
                "Summarize for operations.",
            )

        self.assertEqual(summary, "## Summary\n\nAccurate result")
        self.assertEqual(chunk_count, 1)
