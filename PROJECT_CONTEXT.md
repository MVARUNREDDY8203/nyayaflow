# Project: NyayaFlow (Hackathon MVP)

## Goal
Build a minimal working prototype that:
- Accepts a court judgment PDF
- Extracts key information using AI (Gemini API - free tier)
- Generates a structured action plan
- Allows human verification (approve/edit/reject)
- Displays verified data in a simple dashboard

## Constraints
- 0 budget → use ONLY free/open-source tools
- Use Gemini API for LLM
- Keep architecture SIMPLE (no overengineering)
- Focus on demo, not perfection
- Must be explainable (show evidence snippets)

## Core Flow
1. Upload PDF
2. Extract text
3. Send to LLM (Gemini)
4. Get structured JSON
5. Show in UI
6. Allow human edits
7. Save approved results
8. Display dashboard

## Tech Stack (preferred)
- Backend: FastAPI (Python)
- Frontend: React (or simple HTML if faster)
- PDF parsing: pdfplumber
- OCR (optional): pytesseract
- LLM: Gemini API
- Storage: SQLite (simple)

## LLM Responsibilities
- Extract:
  - case details
  - parties
  - date
  - directives
- Generate:
  - action plan
  - compliance path
  - appeal suggestion
- Return STRICT JSON

## Output Format (MANDATORY)
{
  "case_details": "",
  "parties": [],
  "date": "",
  "directives": [],
  "actions": [
    {
      "action": "",
      "department": "",
      "deadline": "",
      "priority": "",
      "confidence": "",
      "evidence": ""
    }
  ],
  "appeal": {
    "possible": "",
    "deadline": "",
    "reason": ""
  }
}

## Important Notes
- Do NOT over-engineer
- Do NOT add unnecessary abstractions
- Focus on working end-to-end demo
- Mock anything complex if needed