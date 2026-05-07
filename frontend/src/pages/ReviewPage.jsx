import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { verifyRecord } from '../api';

export default function ReviewPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const rawData = location.state?.data;

  const [data, setData] = useState(rawData || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isEdited, setIsEdited] = useState(false);
  const [verifiedBy, setVerifiedBy] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('');

  if (!data) {
    return (
      <div className="page-container">
        <div className="empty-state fade-in">
          <div className="icon">📋</div>
          <h3>No document data to review</h3>
          <p>Please upload a document first</p>
          <br />
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go to Upload
          </button>
        </div>
      </div>
    );
  }

  const updateField = (field, value) => {
    setIsEdited(true);
    setData((prev) => ({ ...prev, [field]: value }));
  };

  const updateAction = (index, field, value) => {
    setIsEdited(true);
    setData((prev) => {
      const actions = [...prev.actions];
      actions[index] = { ...actions[index], [field]: value };
      return { ...prev, actions };
    });
  };

  const removeAction = (index) => {
    setIsEdited(true);
    setData((prev) => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index),
    }));
  };

  const addAction = () => {
    setIsEdited(true);
    setData((prev) => ({
      ...prev,
      actions: [
        ...prev.actions,
        { action: '', department: '', authority: '', assigned_officer: '', deadline: '', deadline_type: '', days_remaining: 0, overdue: false, priority: 'medium', confidence: 'medium', evidence: '' },
      ],
    }));
  };

  const updateAppeal = (field, value) => {
    setIsEdited(true);
    setData((prev) => ({
      ...prev,
      appeal: { ...prev.appeal, [field]: value },
    }));
  };

  const updateExecutiveSummary = (field, value) => {
    setIsEdited(true);
    setData((prev) => ({
      ...prev,
      executive_summary: { ...prev.executive_summary, [field]: value },
    }));
  };

  const handleSubmit = async (status) => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Strip _meta before sending
      const { _meta, ...cleanData } = data;
      const result = await verifyRecord(cleanData, status, verifiedBy, approvalNotes, isEdited);

      if (result.success) {
        if (status === 'approved') {
          setSuccess('Record approved and saved! Redirecting to dashboard...');
          setTimeout(() => navigate('/dashboard'), 1500);
        } else {
          setSuccess('Record rejected.');
          setTimeout(() => navigate('/'), 1500);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header fade-in">
        <h1>Review & Verify</h1>
        <p>Review the AI-assisted extraction below. Edit any fields before approving.</p>
      </div>

      {error && (
        <div className="alert alert-error fade-in">
          <span>⚠️</span> {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success fade-in">
          <span>✅</span> {success}
        </div>
      )}

      {/* Case Details */}
      <div className="card fade-in" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <h2>📋 Case Title</h2>
        </div>

        <div className="form-group">
          <input
            className="form-input"
            value={data.case_details || ''}
            onChange={(e) => updateField('case_details', e.target.value)}
          />
        </div>
      </div>

      {/* Executive Summary */}
      <div className="card fade-in" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <h2>📊 Executive Summary</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Case Summary</label>
            <textarea
              className="form-input"
              rows={2}
              value={data.executive_summary?.case_summary || ''}
              onChange={(e) => updateExecutiveSummary('case_summary', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Compliance Summary</label>
            <textarea
              className="form-input"
              rows={2}
              value={data.executive_summary?.compliance_summary || ''}
              onChange={(e) => updateExecutiveSummary('compliance_summary', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Operational Impact</label>
            <textarea
              className="form-input"
              rows={2}
              value={data.executive_summary?.operational_impact || ''}
              onChange={(e) => updateExecutiveSummary('operational_impact', e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              className="form-input"
              value={data.date || ''}
              onChange={(e) => updateField('date', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Parties (comma-separated)</label>
            <input
              className="form-input"
              value={Array.isArray(data.parties) ? data.parties.join(', ') : data.parties || ''}
              onChange={(e) =>
                updateField(
                  'parties',
                  e.target.value.split(',').map((s) => s.trim())
                )
              }
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Directives (comma-separated)</label>
          <input
            className="form-input"
            value={Array.isArray(data.directives) ? data.directives.join(', ') : data.directives || ''}
            onChange={(e) =>
              updateField(
                'directives',
                e.target.value.split(',').map((s) => s.trim())
              )
            }
          />
        </div>
      </div>

      {/* Actions Table */}
      <div className="card fade-in" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <h2>⚡ Compliance Tasks</h2>
          <button className="btn btn-outline" onClick={addAction}>
            + Add Task
          </button>
        </div>

        {data.actions && data.actions.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Department</th>
                  <th>Authority</th>
                  <th>Execution Owner</th>
                  <th>Deadline</th>
                  <th>Priority</th>
                  <th>Confidence</th>
                  <th>Evidence</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.actions.map((action, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        className="form-input"
                        value={action.action || ''}
                        onChange={(e) => updateAction(i, 'action', e.target.value)}
                        style={{ minWidth: '180px' }}
                      />
                    </td>
                    <td>
                      <input
                        className="form-input"
                        value={action.department || ''}
                        onChange={(e) => updateAction(i, 'department', e.target.value)}
                        style={{ minWidth: '120px' }}
                      />
                    </td>
                    <td>
                      <input
                        className="form-input"
                        value={action.authority || ''}
                        onChange={(e) => updateAction(i, 'authority', e.target.value)}
                        style={{ minWidth: '140px' }}
                      />
                    </td>
                    <td>
                      <input
                        className="form-input"
                        value={action.assigned_officer || ''}
                        onChange={(e) => updateAction(i, 'assigned_officer', e.target.value)}
                        style={{ minWidth: '140px' }}
                      />
                    </td>
                    <td>
                      <input
                        className="form-input"
                        value={action.deadline || ''}
                        onChange={(e) => updateAction(i, 'deadline', e.target.value)}
                        style={{ minWidth: '100px' }}
                      />
                    </td>
                    <td>
                      <select
                        className="form-input"
                        value={action.priority || 'medium'}
                        onChange={(e) => updateAction(i, 'priority', e.target.value)}
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge badge-${action.confidence || 'medium'}`}>
                        {action.confidence || 'medium'}
                      </span>
                    </td>
                    <td>
                      <input
                        className="form-input"
                        value={action.evidence || ''}
                        onChange={(e) => updateAction(i, 'evidence', e.target.value)}
                        style={{ minWidth: '150px' }}
                      />
                    </td>
                    <td>
                      <button
                        className="btn btn-danger"
                        onClick={() => removeAction(i)}
                        style={{ padding: '0.4rem 0.6rem' }}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No compliance tasks extracted. Click "+ Add Task" to add manually.</p>
          </div>
        )}
      </div>

      {/* Appeal Info */}
      <div className="card fade-in" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <h2>⚖️ Appeal Information</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Appeal Possible?</label>
            <select
              className="form-input"
              value={data.appeal?.possible || 'unclear'}
              onChange={(e) => updateAppeal('possible', e.target.value)}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unclear">Unclear</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Appeal Deadline</label>
            <input
              className="form-input"
              value={data.appeal?.deadline || ''}
              onChange={(e) => updateAppeal('deadline', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Reason</label>
            <input
              className="form-input"
              value={data.appeal?.reason || ''}
              onChange={(e) => updateAppeal('reason', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Verification Info */}
      <div className="card fade-in" style={{ marginBottom: '1rem', border: '1px solid var(--accent)' }}>
        <div className="section-header">
          <h2>🛡️ Verification Details</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Verified By (Name / ID)</label>
            <input
              className="form-input"
              placeholder="e.g. Inspector Sharma"
              value={verifiedBy}
              onChange={(e) => setVerifiedBy(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Approval Notes (Optional)</label>
            <input
              className="form-input"
              placeholder="e.g. Corrected timeline per standing order"
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
            />
          </div>
        </div>
        {isEdited && (
          <div style={{ fontSize: '0.8rem', color: 'var(--warning)', marginTop: '0.5rem' }}>
            ⚠️ You have made manual edits to the AI-assisted extraction.
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="actions-bar fade-in">
        <button className="btn btn-outline" onClick={() => navigate('/')} disabled={loading}>
          ← Upload Another
        </button>
        <button className="btn btn-danger" onClick={() => handleSubmit('rejected')} disabled={loading}>
          ✕ Reject
        </button>
        <button className="btn btn-success" onClick={() => handleSubmit('approved')} disabled={loading}>
          {loading ? 'Saving...' : '✓ Approve & Save'}
        </button>
      </div>
    </div>
  );
}
