import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function ConnectivityPage({ onInstanceMeta }) {
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runTests() {
    setLoading(true);
    setError('');
    try {
      const res = await api.runConnectivityChecks();
      setChecks(res.data.checks);
      onInstanceMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runTests();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>AWS Connectivity Diagnostics</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Live verification of STS identity, S3 bucket access, RDS PostgreSQL, EC2 IMDSv2, and application health.
          </p>
        </div>
        <button className="btn btn-primary" onClick={runTests} disabled={loading}>
          <RefreshCw size={15} />
          {loading ? 'Running Tests...' : 'Run All Checks'}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Test Name</th>
                <th>Status</th>
                <th>Response Time</th>
                <th>Last Tested</th>
                <th>Details / Error</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.name}>
                  <td><strong>{c.name}</strong></td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>{c.responseTimeMs !== null ? `${c.responseTimeMs} ms` : 'N/A'}</td>
                  <td>{new Date(c.lastTested).toLocaleTimeString()}</td>
                  <td>
                    {c.error ? (
                      <span style={{ color: 'var(--danger)' }}>{c.error}</span>
                    ) : (
                      <code style={{ fontSize: '0.8rem' }}>{JSON.stringify(c.details)}</code>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
