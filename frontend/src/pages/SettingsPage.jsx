import React from 'react';
import { StatusBadge } from '../components/StatusBadge';

export function SettingsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Environment & Security Settings</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Runtime configuration is managed via environment variables, systemd, and IAM instance profiles.
          </p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Security & Architecture Posture</h3>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <th>AWS Credential Mode</th>
                <td><StatusBadge status="pass" label="EC2 IAM Instance Profile (Default Chain)" /></td>
              </tr>
              <tr>
                <th>RDS Authentication</th>
                <td><StatusBadge status="pass" label="Temporary IAM Auth Tokens + TLS Verified" /></td>
              </tr>
              <tr>
                <th>S3 Storage Access</th>
                <td><StatusBadge status="pass" label="Private Bucket + Short-Lived Presigned URLs" /></td>
              </tr>
              <tr>
                <th>Session Management</th>
                <td><StatusBadge status="pass" label="Stateless HMAC-SHA256 HTTP-Only Cookie" /></td>
              </tr>
              <tr>
                <th>ALB Health Endpoint</th>
                <td><code>GET /health</code> (Unauthenticated, lightweight)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
