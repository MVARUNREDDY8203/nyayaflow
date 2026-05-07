import json
import re
import urllib.request
import urllib.error
import time

# Configure Gemini
GEMINI_API_KEY = "AIzaSyCen0jqrtFiGXD1kmRwV7A_1r7QxB_C3o8"

# Models to try in order of preference
MODELS_TO_TRY = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
]

PROMPT_TEMPLATE = """You are a judicial action intelligence system focused on operational government workflows.
Analyze the following court judgment text and extract structured actionable compliance tasks.

IMPORTANT RULES:
1. Return ONLY valid JSON — no markdown, no backticks, no explanation
2. Follow the exact schema below
3. If a field cannot be determined, use empty string "" or empty array []
4. For confidence, priority, and risk_level, use: "high", "medium", or "low"
5. Extract actual evidence snippets (short quotes from the judgment)

INFERENCE RULES FOR AUTHORITIES & DEPARTMENTS:
Use these operational labels mapping to realistic authorities:
- "Fine recovery" -> Authority: "Trial Court", Department: "Revenue/Accounts"
- "Appearance enforcement" -> Authority: "Trial Court / Police Execution Unit", Department: "Law Enforcement"
- "Record transmission" -> Authority: "Court Registry", Department: "Records Department"
- "Compliance filing" -> Authority: "Legal Compliance Cell", Department: "Legal Department"
Do not use generic labels like "Party 1". Use specific operational units.

INFERENCE RULES FOR DEADLINES & APPEALS:
- Extract explicit deadlines (e.g., "within 30 days").
- Map "forthwith" to "immediate" (days_remaining = 0, urgency = Critical).
- Inferred appeal limitations: If an appeal is dismissed, estimate the statutory appeal window (e.g. 30, 60, or 90 days) and set that as an inferred deadline.
- Using TODAY'S DATE ({current_date}), calculate `days_remaining` from the deadline. If the deadline has passed, set `overdue` to true. If immediate, days_remaining is 0.
- Determine `deadline_type` as "explicit" or "inferred".

EXECUTIVE SUMMARY GUIDELINES:
- Generate a 3-part executive summary: `case_summary` (what happened), `compliance_summary` (what must be done), and `operational_impact` (urgency and responsible authorities).
- Keep summaries extremely concise, operational, and non-legalistic.
- Avoid verbose legal explanations.
- Example: "The High Court dismissed the appeal and ordered immediate sentence execution. Trial Court must recover imposed fine and ensure accused appearance."

REQUIRED JSON SCHEMA:
{{
  "case_details": "Very brief 1-line title of the case",
  "executive_summary": {{
    "case_summary": "Concise summary of what happened",
    "compliance_summary": "Concise summary of what must be done",
    "operational_impact": "Summary of urgency and responsible authorities"
  }},
  "parties": ["Party 1", "Party 2"],
  "date": "Date of judgment (DD/MM/YYYY if available)",
  "directives": ["Directive 1", "Directive 2"],
  "actions": [
    {{
      "action": "actionable compliance task",
      "department": "responsible department (e.g. Legal Department)",
      "authority": "responsible authority (e.g. Court Registry, Police Execution Unit)",
      "assigned_officer": "execution owner (role or title of the specific officer responsible)",
      "deadline": "deadlines (e.g., 'within 30 days', 'YYYY-MM-DD')",
      "deadline_type": "explicit/inferred",
      "days_remaining": integer (number of days left),
      "overdue": boolean (true if deadline has passed),
      "priority": "high/medium/low",
      "confidence": "high/medium/low",
      "evidence": "evidence snippets",
      "risk_level": "high/medium/low"
    }}
  ],
  "appeal": {{
    "possible": "yes/no/unclear",
    "deadline": "Appeal deadline if mentioned",
    "reason": "Grounds for appeal if any"
  }}
}}

COURT JUDGMENT TEXT:
{text}

RESPOND WITH ONLY THE JSON:"""


def _call_gemini(model: str, prompt: str) -> dict:
    """Make a single REST call to Gemini. Raises ValueError on failure."""
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={GEMINI_API_KEY}"
    )
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.1,
            "maxOutputTokens": 4096,
        }
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=120) as resp:
        body = json.loads(resp.read().decode("utf-8"))

    try:
        response_text = body["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError):
        raise ValueError(f"Unexpected Gemini response: {body}")

    # Strip markdown fences if present
    if response_text.startswith("```"):
        response_text = re.sub(r"^```(?:json)?\s*\n?", "", response_text)
        response_text = re.sub(r"\n?```\s*$", "", response_text)

    result = json.loads(response_text)
    return result


def calculate_deterministic_risk(action_dict):
    text = (action_dict.get("action", "") + " " + action_dict.get("evidence", "")).lower()
    days_rem = action_dict.get("days_remaining", 999)
    overdue = action_dict.get("overdue", False)
    
    factors = []
    
    if overdue:
        factors.append("Deadline Overdue")
    elif days_rem <= 3:
        factors.append("Immediate compliance required")
        
    if any(w in text for w in ["warrant", "arrest", "custody", "bail cancelled", "surrender"]):
        factors.append("Arrest/warrant language")
    if any(w in text for w in ["fine", "penalty", "rupees", "rs.", "pay", "deposit"]):
        factors.append("Fine imposed")
    if any(w in text for w in ["sentence", "imprisonment", "rigorous", "conviction"]):
        factors.append("Sentence execution")
    if any(w in text for w in ["contempt", "coercive", "force"]):
        factors.append("Non-compliance consequences")
    if any(w in text for w in ["appeal limitation", "limitation expiry", "time barred"]):
        factors.append("Appeal limitation expiry")
        
    score = 0
    if "Arrest/warrant language" in factors or "Sentence execution" in factors:
        score += 3
    if "Deadline Overdue" in factors or "Immediate compliance required" in factors or "Non-compliance consequences" in factors:
        score += 2
    if "Fine imposed" in factors or "Appeal limitation expiry" in factors:
        score += 1
        
    if score >= 3:
        level = "Critical"
    elif score == 2:
        level = "High"
    elif score == 1:
        level = "Medium"
    else:
        level = "Low"
        
    reason = " | ".join(factors) if factors else "Routine compliance task"
    return level, reason

def generate_action_plan(text: str) -> dict:
    """
    Send extracted text to Gemini and get a structured action plan.
    Tries multiple models with retry on 429/503.
    """
    from backend.services.preprocessor import prepare_judgment_for_llm
    from datetime import datetime
    
    # Intelligently preprocess the document to extract directives and fit context window
    text = prepare_judgment_for_llm(text)

    current_date = datetime.now().strftime("%Y-%m-%d")
    prompt = PROMPT_TEMPLATE.format(text=text, current_date=current_date)
    last_error = None

    for model in MODELS_TO_TRY:
        for attempt in range(2):  # 2 attempts per model
            try:
                print(f"Trying model: {model} (attempt {attempt + 1})")
                result = _call_gemini(model, prompt)

                # Ensure all required keys exist
                required_keys = ["case_details", "executive_summary", "parties", "date", "directives", "actions", "appeal"]
                for key in required_keys:
                    if key not in result:
                        if key == "executive_summary":
                            result[key] = {"case_summary": "", "compliance_summary": "", "operational_impact": ""}
                        else:
                            result[key] = "" if key in ["case_details", "date"] else []
                        
                # Apply deterministic risk engine
                for a in result.get("actions", []):
                    level, reason = calculate_deterministic_risk(a)
                    a["risk_level"] = level
                    a["risk_reason"] = reason

                print(f"Success with model: {model}")
                return result

            except urllib.error.HTTPError as e:
                error_body = e.read().decode("utf-8")
                last_error = f"HTTP {e.code} from {model}: {error_body}"
                if e.code in (429, 503):
                    # Rate limited or overloaded — wait before retrying
                    wait = 5 if attempt == 0 else 10
                    print(f"Model {model} returned {e.code}, waiting {wait}s...")
                    time.sleep(wait)
                else:
                    # Quota exhausted or auth error — skip to next model immediately
                    print(f"Model {model} error {e.code}, trying next model...")
                    break

            except json.JSONDecodeError as e:
                last_error = f"Invalid JSON from {model}: {str(e)}"
                break  # Bad response — try next model

            except Exception as e:
                last_error = f"Error with {model}: {str(e)}"
                break  # Unexpected error — try next model

    raise ValueError(f"All models failed. Last error: {last_error}")
