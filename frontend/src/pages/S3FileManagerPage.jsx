import React, { useEffect, useRef, useState } from 'react';
import { Upload, Download, Trash2, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function S3FileManagerPage({ onInstanceMeta }) {
  const [s3Config, setS3Config] = useState(null);
  const [files, setFiles] = useState([]);
  const [nextToken, setNextToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadState, setUploadState] = useState(null);
  const [notice, setNotice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileInputRef = useRef(null);

  async function loadFiles(token = '') {
    setLoading(true);
    try {
      const res = await api.listS3Files({ continuationToken: token, maxKeys: 25 });
      setFiles(res.data.files);
      setNextToken(res.data.nextContinuationToken);
      onInstanceMeta(res.meta);
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api.getS3Config().then((r) => setS3Config(r.data)).catch(() => {});
    loadFiles();
  }, []);

  async function handleFileUpload(file) {
    if (!file) return;
    setNotice(null);
    setUploadState({
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      progress: 0,
      status: 'Requesting presigned URL...',
    });

    try {
      const presign = await api.presignS3Upload({
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size,
      });
      onInstanceMeta(presign.meta);

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', presign.data.url, true);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            const pct = Math.round((evt.loaded / evt.total) * 100);
            setUploadState((prev) => ({ ...prev, progress: pct, status: `Uploading (${pct}%)...` }));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`S3 upload failed with HTTP ${xhr.status}`));
        };
        xhr.onerror = () => reject(new Error('Network error during direct S3 upload.'));
        xhr.send(file);
      });

      setUploadState((prev) => ({ ...prev, progress: 100, status: 'Completed' }));
      setNotice({ type: 'success', text: `Uploaded "${file.name}" to private S3 bucket.` });
      loadFiles();
    } catch (err) {
      setUploadState((prev) => ({ ...prev, status: 'Failed' }));
      setNotice({ type: 'danger', text: err.message });
    }
  }

  async function handleDownload(key) {
    try {
      const res = await api.presignS3Download(key);
      onInstanceMeta(res.meta);
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteS3File(deleteTarget.key);
      setNotice({ type: 'success', text: `Deleted "${deleteTarget.key}".` });
      setDeleteTarget(null);
      loadFiles();
    } catch (err) {
      setNotice({ type: 'danger', text: err.message });
      setDeleteTarget(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>S3 File Manager</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Private bucket: <code>{s3Config?.bucket || 'loading...'}</code> ({s3Config?.region || ''}) | Presigned URLs
          </p>
        </div>
        <button className="btn" onClick={() => loadFiles()} disabled={loading}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={26} style={{ color: 'var(--primary)', marginBottom: 8 }} />
          <p style={{ fontWeight: 600 }}>Drag and drop a file here, or click to select</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>
            Max size: {s3Config?.maxFileSizeMb || 25} MB | Allowed: TXT, PDF, CSV, JSON, PNG, JPG, ZIP
          </p>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          />
        </div>

        {uploadState && (
          <div style={{ marginTop: 14, padding: 12, background: 'var(--bg)', borderRadius: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 6 }}>
              <span><strong>{uploadState.name}</strong> ({formatBytes(uploadState.size)}, {uploadState.type})</span>
              <span>{uploadState.status}</span>
            </div>
            <div style={{ height: 6, background: 'var(--surface-2)', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${uploadState.progress}%`, height: '100%', background: 'var(--primary)' }} />
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Bucket Objects ({files.length})</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File Name</th>
                <th>Object Key</th>
                <th>Size</th>
                <th>Last Modified</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {files.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ color: 'var(--muted)', textAlign: 'center' }}>
                    {loading ? 'Loading S3 objects...' : 'No objects found in bucket.'}
                  </td>
                </tr>
              ) : (
                files.map((f) => (
                  <tr key={f.key}>
                    <td><strong>{f.name}</strong></td>
                    <td><code>{f.key}</code></td>
                    <td>{formatBytes(f.size)}</td>
                    <td>{f.lastModified ? new Date(f.lastModified).toLocaleString() : 'N/A'}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="btn" onClick={() => handleDownload(f.key)}>
                        <Download size={14} />
                        Download
                      </button>
                      <button className="btn btn-danger" onClick={() => setDeleteTarget(f)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {nextToken && (
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => loadFiles(nextToken)}>
              Next Page
            </button>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete S3 Object"
        message={`Are you sure you want to permanently delete "${deleteTarget?.key}" from S3?`}
        confirmLabel="Delete Object"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
