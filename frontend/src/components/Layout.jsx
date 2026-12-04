import React from 'react';
import {
  LayoutDashboard,
  Server,
  Database,
  FolderOpen,
  Network,
  Activity,
  Settings,
  LogOut,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'ec2', label: 'EC2 Monitoring', icon: Server },
  { id: 'rds', label: 'RDS Database', icon: Database },
  { id: 's3', label: 'S3 File Manager', icon: FolderOpen },
  { id: 'connectivity', label: 'AWS Connectivity', icon: Network },
  { id: 'diagnostics', label: 'Application Diagnostics', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({ activePage, onNavigate, user, instanceMeta, onLogout, children }) {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <h1>Tattvora Lab</h1>
          <p>AWS Infrastructure Dashboard</p>
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Serving Instance:</span>
            <StatusBadge status="info" label={instanceMeta?.instanceId || 'detecting...'} />
            {instanceMeta?.az && <StatusBadge status="info" label={instanceMeta.az} />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Signed in as <strong style={{ color: 'var(--text)' }}>{user?.username}</strong>
            </span>
            <button className="btn" onClick={onLogout}>
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
