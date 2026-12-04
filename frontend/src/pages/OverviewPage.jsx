import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function OverviewPage({ onInstanceMeta }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getOverview();
      setData(res.data);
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
          <h2>Infrastructure Overview</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Real-time measurements from the serving EC2 instance, RDS PostgreSQL, and Amazon S3.
          </p>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && !data && <div className="card">Loading overview metrics...</div>}

      {data && (
        <>
          <div className="grid">
            <div className="card">
              <div className="card-title">EC2 Instance Health</div>
              <div className="card-value">
                <StatusBadge
                  status={data.instance.imdsAvailable ? 'healthy' : 'warn'}
                  label={data.health.ec2Status}
                />
              </div>
              <div className="card-sub">
                ID: {data.instance.instanceId} ({data.instance.availabilityZone})
              </div>
            </div>

            <div className="card">
              <div className="card-title">Application Health</div>
              <div className="card-value">
                <StatusBadge status="healthy" label="Healthy" />
              </div>
              <div className="card-sub">Uptime: {data.health.uptimeSeconds}s | Avg: {data.metrics.avgResponseMs} ms</div>
            </div>

            <div className="card">
              <div className="card-title">RDS Connection</div>
              <div className="card-value">
                <StatusBadge
                  status={data.rds.connected ? 'connected' : 'disconnected'}
                  label={data.rds.connected ? 'Connected' : 'Disconnected'}
                />
              </div>
              <div className="card-sub">
                {data.rds.connected ? `Latency: ${data.rds.latencyMs} ms` : data.rds.error}
              </div>
            </div>

            <div className="card">
              <div className="card-title">S3 Connection</div>
              <div className="card-value">
                <StatusBadge
                  status={data.s3.connected ? 'connected' : 'disconnected'}
                  label={data.s3.connected ? 'Connected' : 'Disconnected'}
                />
              </div>
              <div className="card-sub">
                {data.s3.connected ? `Bucket: ${data.s3.bucket} (${data.s3.latencyMs} ms)` : data.s3.error}
              </div>
            </div>

            <div className="card">
              <div className="card-title">CPU Load (1m)</div>
              <div className="card-value">{data.metrics.cpuLoad1m}</div>
              <div className="card-sub">{data.metrics.cpuCount} vCPU(s) on serving instance</div>
            </div>

            <div className="card">
              <div className="card-title">System Memory Used</div>
              <div className="card-value">{data.metrics.memoryUsedPercent}%</div>
              <div className="card-sub">Node RSS: {data.metrics.processRssMb} MB</div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Recent Activity (Serving Instance)</h3>
            {data.recentActivity.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
                No operations recorded on this instance yet. Run an RDS, S3, or Connectivity test to see live activity.
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Type</th>
                      <th>Summary</th>
                      <th>Instance</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentActivity.map((act) => (
                      <tr key={act.id}>
                        <td>{new Date(act.timestamp).toLocaleTimeString()}</td>
                        <td><code>{act.type}</code></td>
                        <td>{act.summary}</td>
                        <td>{act.instanceId}</td>
                        <td><StatusBadge status={act.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
