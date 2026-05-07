const API_BASE = 'http://localhost:8000';

export async function uploadPDF(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Upload failed');
  }

  return response.json();
}

export async function verifyRecord(data, status, verifiedBy, approvalNotes, isEdited) {
  const response = await fetch(`${API_BASE}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      data, 
      status,
      verified_by: verifiedBy || 'System User',
      approval_notes: approvalNotes || '',
      is_edited: isEdited || false
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Verification failed');
  }

  return response.json();
}

export async function getDashboard() {
  const response = await fetch(`${API_BASE}/dashboard`);

  if (!response.ok) {
    throw new Error('Failed to load dashboard');
  }

  return response.json();
}

export async function updateActionStatus(actionId, status) {
  const response = await fetch(`${API_BASE}/action/${actionId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to update status');
  }

  return response.json();
}
