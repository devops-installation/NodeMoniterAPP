import React from 'react';

export function StatusBadge({ status, label }) {
  const normalized = String(status || '').toLowerCase();
  let cls = 'badge-info';
  if (['ok', 'pass', 'healthy', 'connected', 'success', 'true'].includes(normalized)) {
    cls = 'badge-success';
  } else if (['warn', 'warning', 'unavailable', 'spot'].includes(normalized)) {
    cls = 'badge-warn';
  } else if (['fail', 'error', 'danger', 'disconnected', 'false', 'interrupted'].includes(normalized)) {
    cls = 'badge-danger';
  }

  return <span className={`badge ${cls}`}>{label || status}</span>;
}
