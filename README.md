# NyayaFlow ⚖️

NyayaFlow is an AI-powered Judicial Compliance Intelligence platform designed as a minimal working prototype (MVP) to help parse court judgments, extract critical legal information, and generate structured compliance action plans.

Built with simplicity and explainability in mind, this tool empowers legal professionals, administrators, and decision-makers to transform dense legal PDFs into actionable insights using generative AI.

## 🚀 Features

- **Automated PDF Parsing:** Upload court judgments in PDF format and seamlessly extract text.
- **AI-Powered Extraction:** Leverages Google's Gemini API to accurately extract:
  - Case Details
  - Parties Involved
  - Key Dates
  - Judicial Directives
- **Structured Action Plans:** Generates clear, task-oriented action plans complete with responsible departments, deadlines, and priorities.
- **Explainability:** Links generated tasks back to specific evidence snippets within the judgment.
- **Human-in-the-Loop Verification:** Provides an interface to review, edit, approve, or reject AI-generated insights to ensure high accuracy.
- **Compliance Dashboard:** Displays verified data in a clear, easy-to-read dashboard for tracking.

## 🛠 Tech Stack

NyayaFlow is built using modern, open-source technologies, keeping the architecture straightforward for rapid iteration and deployment.

**Backend:**
- Python 3.12+
- FastAPI (High-performance web framework)
- SQLite (Lightweight, simple storage)
- `pdfplumber` (Reliable PDF parsing)
- Google Gemini API (LLM for text extraction and structuring)

**Frontend:**
- React (Dynamic, component-based user interface)
- Vite (Fast development environment)
- Tailwind CSS (Utility-first styling)

## 📁 Project Structure

```text
nyayaflow/
├── backend/          # FastAPI server, SQLite DB, and AI extraction logic
├── frontend/         # React application and UI components
├── PROJECT_CONTEXT.md# Core documentation outlining project goals and constraints
└── README.md         # This file
```

## 🏁 Getting Started

### Prerequisites

- Python 3.12 or higher
- Node.js 18 or higher
- A Google Gemini API Key

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/MVARUNREDDY8203/nyayaflow.git
   cd nyayaflow
   ```

2. **Backend Setup:**
   ```bash
   cd backend
   python -m venv venv
   # Activate virtual environment
   # Windows:
   venv\Scripts\activate
   # Linux/Mac:
   # source venv/bin/activate
   
   pip install -r requirements.txt
   
   # Create a .env file and add your Gemini API key
   echo "GEMINI_API_KEY=your_api_key_here" > .env
   
   # Run the development server
   uvicorn main:app --reload
   ```

3. **Frontend Setup:**
   Open a new terminal window/tab:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Access the application:**
   Open your browser and navigate to the local URL provided by Vite (usually `http://localhost:5173`).

## 🧠 LLM Integration Details

The Gemini model is strictly prompted to return structured JSON. The required output schema includes:
- `case_details` (String)
- `parties` (Array of Strings)
- `date` (String)
- `directives` (Array of Strings)
- `actions` (Array of Objects containing action, department, deadline, priority, confidence, and evidence)
- `appeal` (Object detailing possibility, deadline, and reasoning)

## 🤝 Contributing

This project is an MVP built for a hackathon. While currently focused on core end-to-end functionality, contributions that improve the UI, refine the AI prompts, or add robust error handling are welcome! 

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
