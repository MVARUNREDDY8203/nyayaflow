import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboard } from '../api';

export default function DashboardPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [filterDept, setFilterDept] = useState('');
  const [filterAuth, setFilterAuth] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const result = await getDashboard();
      setRecords(result.records || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredRecords = () => {
    if (!filterDept && !filterAuth) return records;
    return records.map(r => {
      const filteredActions = (r.actions || []).filter(a => {
        const matchDept = !filterDept || (a.department || '').toLowerCase().includes(filterDept.toLowerCase());
        const matchAuth = !filterAuth || (a.authority || '').toLowerCase().includes(filterAuth.toLowerCase());
        return matchDept && matchAuth;
      });
      return { ...r, actions: filteredActions };
    }).filter(r => r.actions.length > 0);
  };

  const getPriorityBadge = (priority) => {
    const p = (priority || 'medium').toLowerCase();
    return <span className={`badge badge-${p}`}>{p}</span>;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const getUrgency = (daysRemaining, overdue) => {
    if (overdue || daysRemaining < 0) return { label: 'OVERDUE', color: 'var(--danger)', bg: 'var(--danger-bg)' };
    if (daysRemaining <= 3) return { label: 'CRITICAL', color: 'var(--danger)', bg: 'var(--danger-bg)' };
    if (daysRemaining <= 7) return { label: 'HIGH', color: 'var(--warning)', bg: 'var(--warning-bg)' };
    if (daysRemaining <= 30) return { label: 'MEDIUM', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' };
    return { label: 'LOW', color: 'var(--success)', bg: 'var(--success-bg)' };
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-overlay">
          <div className="spinner"></div>
          <div className="loading-text">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header fade-in" style={{ borderBottom: '2px solid var(--border)', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--accent)', fontSize: '2rem' }}>🏛️ Judicial Operations Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Centralized tracker for verified directives and compliance execution</p>
      </div>

      {error && (
        <div className="alert alert-error fade-in">
          <span>⚠️</span> {error}
        </div>
      )}

      <div className="stats-grid fade-in">
        <div className="stat-card">
          <div className="stat-value">{records.length}</div>
          <div className="stat-label">Total Cases</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {records.reduce(
              (sum, r) => sum + (r.actions?.filter((a) => a.status !== 'Completed').length || 0),
              0
            )}
          </div>
          <div className="stat-label">Active Compliance Tasks</div>
        </div>
        <div className="stat-card" style={{ border: '1px solid var(--danger)', background: 'var(--danger-bg)' }}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            {records.reduce(
              (sum, r) => sum + (r.actions?.filter((a) => a.risk_level === 'Critical' || a.risk_level === 'High').length || 0),
              0
            )}
          </div>
          <div className="stat-label" style={{ color: 'var(--danger)' }}>High Risk Matters</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {records.reduce(
              (sum, r) => sum + (r.actions?.filter((a) => a.overdue === true || a.days_remaining < 0).length || 0),
              0
            )}
          </div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }} className="fade-in">
        <input 
          className="form-input" 
          placeholder="Filter by Department..." 
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)} 
        />
        <input 
          className="form-input" 
          placeholder="Filter by Authority..." 
          value={filterAuth}
          onChange={(e) => setFilterAuth(e.target.value)} 
        />
      </div>

      {/* Records */}
      {records.length === 0 ? (
        <div className="empty-state fade-in">
          <div className="icon">📊</div>
          <h3>No approved records yet</h3>
          <p>Upload and verify a court judgment to see it here</p>
          <br />
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Upload Document
          </button>
        </div>
      ) : (
        getFilteredRecords().map((record) => (
          <div
            key={record.id}
            className="record-card fade-in"
            onClick={() => setExpandedId(expandedId === record.id ? null : record.id)}
            style={{ cursor: 'pointer', borderLeft: record.modified_by ? '4px solid var(--accent)' : '4px solid var(--success)' }}
          >
            <div className="record-card-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                  {record.case_details
                    ? record.case_details.length > 120
                      ? record.case_details.substring(0, 120) + '...'
                      : record.case_details
                    : 'Untitled Case'}
                </h3>
                <span className="badge badge-approved" style={{ fontWeight: 600 }}>🛡️ Execution Status: Verified</span>
              </div>
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <span><strong>Case ID:</strong> {record.id.toString().padStart(6, '0')}</span>
                <span><strong>Court:</strong> High Court</span>
                <span><strong>Date:</strong> {record.date || 'No date'}</span>
              </div>
            </div>

            <div className="record-meta">
              <span className="record-meta-item">📅 {record.date || 'No date'}</span>
              <span className="record-meta-item">
                👥 {Array.isArray(record.parties) ? record.parties.join(', ') : record.parties || 'N/A'}
              </span>
              <span className="record-meta-item">
                ⚡ {record.actions?.length || 0} tasks
              </span>
              {record.verified_by && (
                <span className="record-meta-item" style={{ color: 'var(--success)' }}>
                  ✓ Verified by {record.verified_by}
                </span>
              )}
              {record.modified_by && (
                <span className="record-meta-item" style={{ color: 'var(--warning)' }}>
                  ✏️ Human Edited
                </span>
              )}
            </div>

            {expandedId === record.id && (
              <div className="record-actions-list" style={{ animation: 'fadeIn 0.2s ease', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                {record.executive_summary && (
                  <div style={{ marginBottom: '1.5rem', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-sm)', borderLeft: '4px solid var(--accent)' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--accent)', marginBottom: '0.75rem', fontWeight: 700 }}>📊 EXECUTIVE SUMMARY</h4>
                    <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.9rem' }}>
                      {record.executive_summary.case_summary && (
                        <div><strong style={{ color: 'var(--text-primary)' }}>What Happened:</strong> <span style={{ color: 'var(--text-secondary)' }}>{record.executive_summary.case_summary}</span></div>
                      )}
                      {record.executive_summary.compliance_summary && (
                        <div><strong style={{ color: 'var(--text-primary)' }}>Compliance Required:</strong> <span style={{ color: 'var(--text-secondary)' }}>{record.executive_summary.compliance_summary}</span></div>
                      )}
                      {record.executive_summary.operational_impact && (
                        <div><strong style={{ color: 'var(--text-primary)' }}>Operational Impact:</strong> <span style={{ color: 'var(--text-secondary)' }}>{record.executive_summary.operational_impact}</span></div>
                      )}
                    </div>
                  </div>
                )}

                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '1rem', borderBottom: '2px solid var(--accent)', paddingBottom: '0.5rem', display: 'inline-block' }}>
                  ⏳ COMPLIANCE TIMELINE
                </h4>
                {record.actions?.map((action, i) => {
                  const urgency = getUrgency(action.days_remaining, action.overdue);
                  return (
                  <div key={i} className="action-item" style={{ borderLeft: `4px solid ${urgency.color}` }}>
                    <span 
                      style={{ 
                        background: urgency.bg, color: urgency.color, 
                        padding: '0.25rem 0.625rem', borderRadius: '9999px', 
                        fontSize: '0.75rem', fontWeight: 600 
                      }}
                    >
                      {urgency.label}
                    </span>
                    <div className="action-text">
                      <div style={{ fontWeight: 600, marginBottom: '0.2rem' }}>{action.action}</div>
                      <div className="action-dept" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                        {action.department && <span>🏢 <strong>Dept:</strong> {action.department}</span>}
                        {action.authority && <span>🏛️ <strong>Authority:</strong> {action.authority}</span>}
                        {action.assigned_officer && <span>👤 <strong>Owner:</strong> {action.assigned_officer}</span>}
                        <span style={{ color: action.overdue ? 'var(--danger)' : 'inherit' }}>
                          ⏰ <strong>Due:</strong> {action.deadline} 
                          {action.deadline_type && ` (${action.deadline_type})`}
                          {' · '}
                          <strong>
                            {action.overdue ? `Overdue by ${Math.abs(action.days_remaining)} days` : `${action.days_remaining} days remaining`}
                          </strong>
                        </span>
                        {action.risk_level && (
                          <div style={{ marginTop: '0.4rem', padding: '0.5rem', background: action.risk_level === 'Critical' ? 'rgba(255,107,107,0.15)' : 'rgba(255,169,77,0.1)', borderRadius: 'var(--radius-sm)', borderLeft: action.risk_level === 'Critical' ? '3px solid var(--danger)' : '3px solid var(--warning)', fontSize: '0.8rem' }}>
                            <span style={{ fontWeight: 'bold', color: action.risk_level === 'Critical' ? 'var(--danger)' : 'var(--warning)' }}>
                              🛡️ {action.risk_level} Risk:
                            </span> {action.risk_reason || 'Routine compliance task'}
                          </div>
                        )}
                      </div>
                      {action.evidence && (
                        <div
                          style={{
                            marginTop: '0.35rem',
                            fontSize: '0.8rem',
                            color: 'var(--text-muted)',
                            fontStyle: 'italic',
                          }}
                        >
                          Evidence: "{action.evidence}"
                        </div>
                      )}
                    </div>
                  </div>
                );})}

                {record.appeal && (
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                      APPEAL INFO
                    </h4>
                    <div style={{ fontSize: '0.85rem' }}>
                      Possible: <strong>{record.appeal.possible || 'N/A'}</strong>
                      {record.appeal.deadline && ` · Deadline: ${record.appeal.deadline}`}
                      {record.appeal.reason && ` · ${record.appeal.reason}`}
                    </div>
                  </div>
                )}

                {/* Verification History Panel */}
                <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                  <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    📖 VERIFICATION HISTORY
                  </h4>
                  {record.logs && record.logs.length > 0 ? (
                    <div style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {record.logs.map((log, idx) => (
                        <div key={idx} style={{ paddingLeft: '0.5rem', borderLeft: '2px solid var(--border)' }}>
                          <div><strong>{log.action}</strong> by {log.user}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{formatDate(log.timestamp)} · {log.details}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No history available</div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))
      )}

      {records.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <button className="btn btn-outline" onClick={fetchRecords}>
            🔄 Refresh
          </button>
        </div>
      )}
    </div>
  );
}
