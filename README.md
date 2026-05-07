# NyayaFlow

NyayaFlow is a judicial compliance intelligence platform built as a minimal working prototype (MVP). It streamlines the processing of court judgments by extracting key information using AI, generating structured action plans, and allowing for human verification and tracking.

## 🚀 Features

- **PDF Upload:** Accepts court judgment PDFs for processing.
- **AI Extraction:** Utilizes Google's Gemini API to automatically extract key case details, parties involved, dates, and directives from the legal documents.
- **Action Plan Generation:** Generates a structured compliance path and action plan based on the court's directives.
- **Human-in-the-loop Verification:** Provides an interface for human reviewers to verify, approve, edit, or reject AI-extracted data and action items to ensure accuracy.
- **Dashboard:** Displays verified data in an easy-to-use dashboard, including actionable items, deadlines, and responsible departments.
- **Explainability:** Links extracted data points to specific evidence snippets within the original document.

## 🛠️ Technology Stack

- **Backend:** FastAPI (Python)
- **Frontend:** React / Vite
- **AI/LLM:** Google Gemini API
- **Database:** SQLite
- **PDF Processing:** pdfplumber

## 🏃‍♂️ Getting Started

### Prerequisites

- Python 3.9+
- Node.js & npm
- Google Gemini API Key

### Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   source venv/Scripts/activate  # Windows
   # or
   source venv/bin/activate      # Linux/Mac
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set your environment variables (e.g., in a `.env` file):
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```
5. Run the FastAPI development server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## 📜 Core Workflow

1.  **Upload:** User uploads a PDF judgment.
2.  **Extract:** System extracts text and sends it to the Gemini LLM.
3.  **Process:** LLM returns a structured JSON containing case details, directives, and a suggested action plan.
4.  **Review:** Data is presented in the UI for human review and editing.
5.  **Save:** Approved results are saved to the SQLite database.
6.  **Track:** Verified actionable items are displayed on the operational dashboard.

## 🤝 Contributing

This project was built as an MVP, focusing on core functionality and end-to-end flow.
