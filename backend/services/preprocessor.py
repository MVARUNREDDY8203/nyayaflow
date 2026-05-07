import logging

logger = logging.getLogger(__name__)

IMPORTANT_KEYWORDS = [
    "accordingly", "ordered", "it is ordered", "directed", "shall", "must", 
    "liable", "sentence", "fine", "imprisonment", "appeal dismissed", 
    "appeal allowed", "disposed of", "compliance", "coercive steps", 
    "execution", "trial court", "forthwith", "within", "penalty", "custody", 
    "bail", "convicted", "acquitted", "punishment", "recovery", "costs", 
    "warrant", "presence", "appear before", "default", "mandatory", 
    "remanded", "release", "compensation", "prosecution proved", 
    "dismissed", "affirmed", "modified", "sentence awarded", "pay fine", 
    "undergo imprisonment"
]

def prepare_judgment_for_llm(text: str) -> str:
    """
    Smart preprocessing to optimize legal text for LLM extraction.
    Preserves first 15% and last 40%, and extracts keyword-heavy paragraphs from the middle.
    """
    original_length = len(text)
    
    # Split text into paragraphs
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    total_paragraphs = len(paragraphs)
    
    if total_paragraphs == 0:
        return text

    # Calculate indices for 15% start and 40% end
    start_idx = max(1, int(total_paragraphs * 0.15))
    end_idx = min(total_paragraphs - 1, total_paragraphs - int(total_paragraphs * 0.40))
    
    if end_idx <= start_idx:
        # Document too short to split meaningfully, just return as is
        return text

    # Extract first 15% and last 40%
    start_paragraphs = paragraphs[:start_idx]
    end_paragraphs = paragraphs[end_idx:]
    
    # Process middle portion
    middle_paragraphs = paragraphs[start_idx:end_idx]
    
    extracted_middle = []
    extracted_indices = set()
    
    for i, p in enumerate(middle_paragraphs):
        p_lower = p.lower()
        if any(kw in p_lower for kw in IMPORTANT_KEYWORDS):
            # Extract previous, current, next
            for j in [i-1, i, i+1]:
                if 0 <= j < len(middle_paragraphs) and j not in extracted_indices:
                    extracted_middle.append(middle_paragraphs[j])
                    extracted_indices.add(j)

    # Combine parts
    optimized_paragraphs = []
    optimized_paragraphs.extend(start_paragraphs)
    
    if extracted_middle:
        optimized_paragraphs.append("\n\n[... Middle sections omitted for brevity. Key operative paragraphs extracted below ...]\n\n")
        optimized_paragraphs.extend(extracted_middle)
        optimized_paragraphs.append("\n\n[... Resuming final sections of document ...]\n\n")
    else:
        optimized_paragraphs.append("\n\n[... Middle sections omitted for brevity ...]\n\n")

    optimized_paragraphs.extend(end_paragraphs)
    
    optimized_text = "\n\n".join(optimized_paragraphs)
    optimized_length = len(optimized_text)
    
    # Add debug logging as requested
    print(f"DEBUG: Original text length: {original_length}")
    print(f"DEBUG: Optimized text length: {optimized_length}")
    print(f"DEBUG: Total paragraphs: {total_paragraphs}")
    print(f"DEBUG: Extracted middle directive paragraphs: {len(extracted_indices)}")
    print(f"DEBUG: Final judgment section preserved: Yes (last 40%)")
    
    return optimized_text
