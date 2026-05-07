import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadPDF } from '../api';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const steps = [
    'Uploading PDF...',
    'Extracting text from document...',
    'Analyzing with Gemini AI...',
    'Generating action plan...',
  ];

  const handleFile = (f) => {
    setError('');
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file');
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError('File too large (max 20MB)');
      return;
    }
    setFile(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const onDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onDragLeave = () => setDragOver(false);

  const onFileSelect = (e) => {
    const f = e.target.files[0];
    if (f) handleFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setLoadingStep(0);

    // Simulate step progression
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => Math.min(prev + 1, steps.length - 1));
    }, 2000);

    try {
      const result = await uploadPDF(file);
      clearInterval(stepInterval);

      if (result.success) {
        // Navigate to review page with extracted data
        navigate('/review', { state: { data: result.data } });
      } else {
        setError('Processing failed. Please try again.');
      }
    } catch (err) {
      clearInterval(stepInterval);
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="card">
          <div className="loading-overlay fade-in">
            <div className="spinner"></div>
            <div className="loading-text">Processing your document...</div>
            <div className="loading-steps">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className={`loading-step ${
                    i < loadingStep ? 'done' : i === loadingStep ? 'active' : ''
                  }`}
                >
                  <span>{i < loadingStep ? '✓' : i === loadingStep ? '⟳' : '○'}</span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header fade-in">
        <h1>Upload Court Judgment</h1>
        <p>Upload a PDF of a court judgment to extract verified directives using AI-assisted extraction — human verified</p>
      </div>

      {error && (
        <div className="alert alert-error fade-in">
          <span>⚠️</span> {error}
        </div>
      )}

      <div
        className={`upload-zone fade-in ${dragOver ? 'drag-over' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".pdf"
          onChange={onFileSelect}
          style={{ display: 'none' }}
        />

        <div className="icon">📄</div>
        <h3>Drop your PDF here or click to browse</h3>
        <p>Supports text-based PDF documents up to 20MB</p>

        {file && (
          <div className="file-info">
            <span>📎</span>
            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </div>
        )}
      </div>

      {file && (
        <div className="actions-bar fade-in" style={{ borderTop: 'none', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={handleUpload}>
            🚀 Analyze Document
          </button>
          <button className="btn btn-outline" onClick={() => setFile(null)}>
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
