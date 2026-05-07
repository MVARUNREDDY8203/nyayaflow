from backend.services.pdf_parser import extract_text
from backend.services.llm import generate_action_plan


def process_document(file_bytes: bytes) -> dict:
    """
    Full pipeline: PDF bytes -> text extraction -> LLM analysis -> structured JSON.
    """
    # Step 1: Extract text from PDF
    text = extract_text(file_bytes)

    # Step 2: Send to Gemini for analysis
    result = generate_action_plan(text)

    # Step 3: Attach raw text length for reference
    result["_meta"] = {
        "text_length": len(text),
        "pages_text_preview": text[:500] + "..." if len(text) > 500 else text
    }

    return result
