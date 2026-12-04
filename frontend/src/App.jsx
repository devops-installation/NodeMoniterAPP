import React, { useEffect, useState } from 'react';
import { api } from './services/api';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { Ec2MonitoringPage } from './pages/Ec2MonitoringPage';
import { RdsDatabasePage } from './pages/RdsDatabasePage';
import { S3FileManagerPage } from './pages/S3FileManagerPage';
import { ConnectivityPage } from './pages/ConnectivityPage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activePage, setActivePage] = useState('overview');
  const [instanceMeta, setInstanceMeta] = useState({ instanceId: null, az: null });

  useEffect(() => {
    api
      .me()
      .then((res) => {
        setUser({ username: res.data.username });
        setInstanceMeta(res.meta);
      })
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogout() {
    await api.logout().catch(() => {});
    setUser(null);
  }

  if (checkingAuth) {
    return <div className="login-wrap">Loading Tattvora Infrastructure Lab...</div>;
  }

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={(u, meta) => {
          setUser(u);
          setInstanceMeta(meta);
        }}
      />
    );
  }

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      user={user}
      instanceMeta={instanceMeta}
      onLogout={handleLogout}
    >
      {activePage === 'overview' && <OverviewPage onInstanceMeta={setInstanceMeta} />}
      {activePage === 'ec2' && <Ec2MonitoringPage onInstanceMeta={setInstanceMeta} />}
      {activePage === 'rds' && <RdsDatabasePage onInstanceMeta={setInstanceMeta} />}
      {activePage === 's3' && <S3FileManagerPage onInstanceMeta={setInstanceMeta} />}
      {activePage === 'connectivity' && <ConnectivityPage onInstanceMeta={setInstanceMeta} />}
      {activePage === 'diagnostics' && <DiagnosticsPage onInstanceMeta={setInstanceMeta} />}
      {activePage === 'settings' && <SettingsPage />}
    </Layout>
  );
}
