import React, { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function Ec2MonitoringPage({ onInstanceMeta }) {
  const [meta, setMeta] = useState(null);
  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [mRes, sRes] = await Promise.all([api.getEc2Metadata(), api.getEc2Spot()]);
      setMeta(mRes.data);
      setSpot(sRes.data);
      onInstanceMeta(mRes.meta);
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
          <h2>EC2 Instance Monitoring (IMDSv2)</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Live instance metadata, Spot lifecycle status, and OS metrics from the serving EC2 instance.
          </p>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {spot?.interruptionDetected && (
        <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={20} />
          <div>
            <strong>SPOT INTERRUPTION NOTICE DETECTED!</strong> Instance is scheduled for termination/interruption:{' '}
            <code>{JSON.stringify(spot.notice)}</code>
          </div>
        </div>
      )}

      {meta && (
        <>
          <div className="alert alert-warn">{meta.multiInstanceNote}</div>

          {!meta.imds.available && (
            <div className="alert alert-warn">
              IMDSv2 is unavailable ({meta.imds.reason}). Running outside EC2 or IMDSv2 is disabled.
            </div>
          )}

          <div className="grid">
            <div className="card">
              <div className="card-title">Instance Identity</div>
              <div className="card-value" style={{ fontSize: '1.1rem' }}>
                {meta.imds.instanceId || meta.system.hostname}
              </div>
              <div className="card-sub">
                Type: {meta.imds.instanceType || 'N/A'} | Lifecycle:{' '}
                <StatusBadge status={meta.imds.isSpot ? 'spot' : 'info'} label={meta.imds.lifecycle} />
              </div>
            </div>

            <div className="card">
              <div className="card-title">Network & Placement</div>
              <div className="card-value" style={{ fontSize: '1.1rem' }}>
                {meta.imds.availabilityZone || 'Unavailable'}
              </div>
              <div className="card-sub">
                Private IP: {meta.imds.privateIp || 'N/A'} | VPC: {meta.imds.vpcId || 'N/A'}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Memory & CPU</div>
              <div className="card-value">{meta.system.memory.usedPercent}% RAM</div>
              <div className="card-sub">
                {meta.system.memory.freeMb} MB free / {meta.system.memory.totalMb} MB | Load:{' '}
                {meta.system.loadAverage.join(', ')}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Disk & Uptime</div>
              <div className="card-value">
                {meta.system.disk.available ? `${meta.system.disk.usedPercent}% Used` : 'Unavailable'}
              </div>
              <div className="card-sub">
                {meta.system.disk.available ? `${meta.system.disk.freeGb} GB free | ` : ''}
                OS Uptime: {meta.system.instanceUptimeSeconds}s
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Detailed Instance & Spot Attributes</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr><th>Instance ID</th><td>{meta.imds.instanceId || 'Unavailable'}</td></tr>
                  <tr><th>AWS Region</th><td>{meta.imds.region || 'Unavailable'}</td></tr>
                  <tr><th>Subnet ID</th><td>{meta.imds.subnetId || 'Unavailable'}</td></tr>
                  <tr><th>Operating System</th><td>{meta.system.operatingSystem}</td></tr>
                  <tr><th>Node.js Version</th><td>{meta.system.nodeVersion}</td></tr>
                  <tr><th>Process Uptime</th><td>{meta.system.processUptimeSeconds} seconds</td></tr>
                  <tr>
                    <th>Spot Interruption Notice</th>
                    <td>
                      <StatusBadge
                        status={spot?.interruptionDetected ? 'interrupted' : 'ok'}
                        label={spot?.interruptionDetected ? 'Interruption Detected' : 'No Interruption Notice'}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
