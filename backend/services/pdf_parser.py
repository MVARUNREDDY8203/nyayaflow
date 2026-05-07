import pdfplumber
import io


def extract_text(file_bytes: bytes) -> str:
    """
    Extract text from all pages of a PDF.
    Handles empty pages safely by skipping them.
    """
    text_parts = []

    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for i, page in enumerate(pdf.pages):
                page_text = page.extract_text()
                if page_text and page_text.strip():
                    text_parts.append(page_text.strip())

        if not text_parts:
            raise ValueError(
                "No text could be extracted from the PDF. "
                "The document may be scanned/image-based (OCR not supported in this version)."
            )

        return "\n\n".join(text_parts)

    except Exception as e:
        if "No text" in str(e):
            raise
        raise ValueError(f"Failed to parse PDF: {str(e)}")
