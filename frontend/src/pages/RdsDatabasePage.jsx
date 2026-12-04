import React, { useEffect, useState } from 'react';
import { RefreshCw, Plus, Trash2, Edit3, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';

export function RdsDatabasePage({ onInstanceMeta }) {
  const [status, setStatus] = useState(null);
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const [form, setForm] = useState({ testName: '', description: '', category: 'benchmark', testValue: '' });
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadStatus() {
    try {
      const res = await api.getRdsStatus();
      setStatus(res.data);
      onInstanceMeta(res.meta);
    } catch (err) {
      setStatus(err.data || { connected: false, error: err.message });
    }
  }

  async function loadRecords(targetPage = page, targetSearch = search) {
    setLoading(true);
    try {
      const res = await api.listRdsRecords({ page: targetPage, pageSize: 10, search: targetSearch });
      setRecords(res.data.records);
      setTotal(res.data.total);
      setPage(res.data.page);
      setTotalPages(res.data.totalPages);
      onInstanceMeta(res.meta);
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
    loadRecords(1, '');
  }, []);

  async function handleTestConnection() {
    setNotice(null);
    try {
      const res = await api.testRdsConnection();
      setTestResult(res.data);
      onInstanceMeta(res.meta);
      setNotice({ type: 'success', text: `PostgreSQL connection succeeded in ${res.data.latencyMs} ms.` });
      loadStatus();
    } catch (err) {
      setNotice({ type: 'danger', text: `Connection test failed: ${err.message}` });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);
    try {
      if (editingId) {
        await api.updateRdsRecord(editingId, form);
        setNotice({ type: 'success', text: `Updated record #${editingId}.` });
        setEditingId(null);
      } else {
        const res = await api.createRdsRecord(form);
        setNotice({ type: 'success', text: `Inserted record "${res.data.record.test_name}" (ID ${res.data.record.id}).` });
      }
      setForm({ testName: '', description: '', category: 'benchmark', testValue: '' });
      loadRecords(1, search);
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteRdsRecord(deleteTarget.id);
      setNotice({ type: 'success', text: `Deleted record #${deleteTarget.id}.` });
      setDeleteTarget(null);
      loadRecords(page, search);
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
      setDeleteTarget(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Amazon RDS PostgreSQL</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            IAM-authenticated PostgreSQL connection with TLS certificate verification and live CRUD testing.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={handleTestConnection}>
            <CheckCircle size={15} />
            Test Database Connection
          </button>
          <button className="btn" onClick={() => { loadStatus(); loadRecords(page, search); }}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

      {status && (
        <div className="grid">
          <div className="card">
            <div className="card-title">Connection Status</div>
            <div className="card-value">
              <StatusBadge status={status.connected ? 'connected' : 'disconnected'} label={status.connected ? 'Connected' : 'Disconnected'} />
            </div>
            <div className="card-sub">
              IAM Auth: {status.iamAuth ? 'Enabled' : 'Disabled'} | TLS: {status.ssl ? 'Verified' : 'Off'}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Endpoint & Database</div>
            <div className="card-value" style={{ fontSize: '1rem' }}>{status.database}</div>
            <div className="card-sub" style={{ wordBreak: 'break-all' }}>{status.endpoint} ({status.username})</div>
          </div>
          <div className="card">
            <div className="card-title">Latency & Pool</div>
            <div className="card-value">{status.latencyMs ?? testResult?.latencyMs ?? 'N/A'} ms</div>
            <div className="card-sub">
              Pool: total={status.poolTotalCount ?? 0}, idle={status.poolIdleCount ?? 0}, waiting={status.poolWaitingCount ?? 0}
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>
          {editingId ? `Edit Test Record #${editingId}` : 'Insert Test Record'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="form-grid" style={{ marginBottom: 12 }}>
            <input
              className="input"
              placeholder="Test name *"
              value={form.testName}
              onChange={(e) => setForm({ ...form, testName: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Category * (e.g. benchmark, latency)"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Test value *"
              value={form.testValue}
              onChange={(e) => setForm({ ...form, testValue: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" type="submit">
              <Plus size={15} />
              {editingId ? 'Save Changes' : 'Insert Test Record'}
            </button>
            {editingId && (
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({ testName: '', description: '', category: 'benchmark', testValue: '' });
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="page-header" style={{ marginBottom: 12 }}>
          <h3 style={{ fontSize: '1rem' }}>Stored Records ({total})</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadRecords(1, search);
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Search name, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn" type="submit">Search</button>
          </form>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Test Name</th>
                <th>Category</th>
                <th>Value</th>
                <th>Instance</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ color: 'var(--muted)', textAlign: 'center' }}>
                    {loading ? 'Loading records...' : 'No records found.'}
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>
                      <strong>{r.test_name}</strong>
                      {r.description && <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{r.description}</div>}
                    </td>
                    <td><StatusBadge status="info" label={r.category} /></td>
                    <td><code>{r.test_value}</code></td>
                    <td>{r.created_by_instance}</td>
                    <td>{new Date(r.created_at).toLocaleString()}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn"
                        onClick={() => {
                          setEditingId(r.id);
                          setForm({
                            testName: r.test_name,
                            description: r.description || '',
                            category: r.category,
                            testValue: r.test_value,
                          });
                        }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button className="btn btn-danger" onClick={() => setDeleteTarget(r)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Page {page} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" disabled={page <= 1} onClick={() => loadRecords(page - 1, search)}>
              Previous
            </button>
            <button className="btn" disabled={page >= totalPages} onClick={() => loadRecords(page + 1, search)}>
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Test Record"
        message={`Are you sure you want to delete "${deleteTarget?.test_name}" (ID ${deleteTarget?.id}) from RDS?`}
        confirmLabel="Delete Record"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
