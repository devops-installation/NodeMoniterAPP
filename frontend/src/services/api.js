async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const instanceId = res.headers.get('X-Tattvora-Instance-Id');
  const az = res.headers.get('X-Tattvora-AZ');

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (_) {
      data = { raw: text };
    }
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return { data, meta: { instanceId, az } };
}

export const api = {
  login: (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  getOverview: () => request('/api/overview'),
  getEc2Metadata: () => request('/api/ec2/metadata'),
  getEc2Spot: () => request('/api/ec2/spot'),
  getRdsStatus: () => request('/api/rds/status'),
  testRdsConnection: () => request('/api/rds/test', { method: 'POST' }),
  listRdsRecords: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/rds/records?${qs}`);
  },
  createRdsRecord: (payload) =>
    request('/api/rds/records', { method: 'POST', body: JSON.stringify(payload) }),
  updateRdsRecord: (id, payload) =>
    request(`/api/rds/records/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRdsRecord: (id) =>
    request(`/api/rds/records/${id}`, { method: 'DELETE' }),
  getS3Config: () => request('/api/s3/config'),
  listS3Files: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/s3/files?${qs}`);
  },
  presignS3Upload: (payload) =>
    request('/api/s3/presign-upload', { method: 'POST', body: JSON.stringify(payload) }),
  presignS3Download: (key) =>
    request(`/api/s3/presign-download?key=${encodeURIComponent(key)}`),
  deleteS3File: (key) =>
    request(`/api/s3/files?key=${encodeURIComponent(key)}`, { method: 'DELETE' }),
  runConnectivityChecks: () => request('/api/connectivity/run'),
  getDiagnostics: () => request('/api/diagnostics'),
};
