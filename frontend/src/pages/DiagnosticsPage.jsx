import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function DiagnosticsPage({ onInstanceMeta }) {
  const [diag, setDiag] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDiagnostics();
      setDiag(res.data);
      onInstanceMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Application Diagnostics</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Node.js runtime telemetry, request counters, memory footprint, and recent structured logs.
          </p>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {diag && (
        <>
          <div className="grid">
            <div className="card">
              <div className="card-title">Runtime & Uptime</div>
              <div className="card-value">{diag.nodeVersion}</div>
              <div className="card-sub">Uptime: {diag.uptimeSeconds}s | Started: {new Date(diag.startedAt).toLocaleString()}</div>
            </div>
            <div className="card">
              <div className="card-title">Requests & Errors</div>
              <div className="card-value">{diag.requestCount} reqs</div>
              <div className="card-sub">Errors: {diag.errorCount} | Avg Latency: {diag.avgResponseMs} ms</div>
            </div>
            <div className="card">
              <div className="card-title">Process Memory</div>
              <div className="card-value">{diag.processMemory.rssMb} MB RSS</div>
              <div className="card-sub">Heap: {diag.processMemory.heapUsedMb} / {diag.processMemory.heapTotalMb} MB</div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Recent Application Logs</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Level</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {diag.recentLogs.map((l, idx) => (
                    <tr key={idx}>
                      <td>{new Date(l.timestamp).toLocaleTimeString()}</td>
                      <td><StatusBadge status={l.level} /></td>
                      <td><code>{l.message}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
