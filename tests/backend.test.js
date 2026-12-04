const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { loadEnv } = require('../backend/src/config/env');
const { createApp } = require('../backend/src/app');

function makeTestConfig() {
  return loadEnv({
    NODE_ENV: 'test',
    PORT: '0',
    AWS_REGION: 'ap-south-1',
    S3_BUCKET_NAME: 'tattvora-lab-test-bucket',
    RDS_HOST: 'localhost',
    RDS_DATABASE: 'tattvora_lab',
    RDS_USERNAME: 'tattvora_iam_user',
    DASHBOARD_USER: 'admin',
    DASHBOARD_AUTH_SECRET: 'test-password-123',
    SESSION_SECRET: 'test-session-secret-xyz',
    COOKIE_SECURE: 'false',
  });
}

function createMocks() {
  const store = [];
  let nextId = 1;

  const recordsRepo = {
    testConnection: async () => ({
      connected: true,
      latencyMs: 4,
      version: 'PostgreSQL 15.15 (mocked)',
      serverTime: new Date().toISOString(),
    }),
    listRecords: async ({ search = '', page = 1, pageSize = 10 } = {}) => {
      const filtered = store.filter(
        (r) =>
          r.test_name.includes(search) ||
          r.category.includes(search) ||
          r.description.includes(search)
      );
      return {
        records: filtered.slice((page - 1) * pageSize, page * pageSize),
        total: filtered.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      };
    },
    createRecord: async ({ testName, description, category, testValue, instanceId }) => {
      const rec = {
        id: nextId++,
        test_name: testName,
        description,
        category,
        test_value: testValue,
        created_by_instance: instanceId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      store.unshift(rec);
      return rec;
    },
    updateRecord: async (id, { testName, description, category, testValue }) => {
      const rec = store.find((r) => r.id === id);
      if (!rec) return null;
      rec.test_name = testName;
      rec.description = description;
      rec.category = category;
      rec.test_value = testValue;
      rec.updated_at = new Date().toISOString();
      return rec;
    },
    deleteRecord: async (id) => {
      const idx = store.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      store.splice(idx, 1);
      return true;
    },
    getStatusMeta: () => ({
      lastSuccessAt: new Date().toISOString(),
      lastError: null,
      poolTotalCount: 1,
      poolIdleCount: 1,
      poolWaitingCount: 0,
    }),
  };

  const s3Files = [
    {
      key: 'lab-uploads/sample.json',
      name: 'sample.json',
      size: 128,
      lastModified: new Date().toISOString(),
      eTag: 'abc123',
    },
  ];

  const s3Service = {
    checkBucketAccess: async () => ({
      connected: true,
      bucket: 'tattvora-lab-test-bucket',
      region: 'ap-south-1',
      responseTimeMs: 12,
    }),
    listObjects: async () => ({
      bucket: 'tattvora-lab-test-bucket',
      files: s3Files,
      isTruncated: false,
      nextContinuationToken: null,
      keyCount: s3Files.length,
    }),
    createPresignedUploadUrl: async ({ fileName, contentType, fileSize }) => {
      if (!fileName || fileSize <= 0 || contentType === 'application/x-msdownload') {
        const err = new Error('Invalid upload request');
        err.status = 400;
        throw err;
      }
      return {
        url: `https://tattvora-lab-test-bucket.s3.ap-south-1.amazonaws.com/lab-uploads/${fileName}?X-Amz-Signature=mock`,
        key: `lab-uploads/${fileName}`,
        bucket: 'tattvora-lab-test-bucket',
        expiresInSeconds: 300,
      };
    },
    createPresignedDownloadUrl: async (key) => ({
      url: `https://tattvora-lab-test-bucket.s3.ap-south-1.amazonaws.com/${key}?X-Amz-Signature=mock`,
      key,
      bucket: 'tattvora-lab-test-bucket',
      expiresInSeconds: 300,
    }),
    deleteObject: async (key) => ({ deleted: true, key, bucket: 'tattvora-lab-test-bucket' }),
  };

  const stsService = {
    getCallerIdentity: async () => ({
      accountId: '364503394932',
      arn: 'arn:aws:sts::364503394932:assumed-role/tattvora-lab-role/i-0123456789abcdef0',
      userId: 'AROAMOCK:i-0123456789abcdef0',
      region: 'ap-south-1',
      responseTimeMs: 9,
    }),
  };

  const imdsService = {
    getInstanceMetadata: async () => ({
      available: true,
      responseTimeMs: 2,
      instanceId: 'i-0123456789abcdef0',
      instanceType: 't3.micro',
      availabilityZone: 'ap-south-1a',
      region: 'ap-south-1',
      privateIp: '10.20.11.15',
      vpcId: 'vpc-0123456789',
      subnetId: 'subnet-0123456789',
      lifecycle: 'spot',
      isSpot: true,
    }),
    getSpotInterruptionNotice: async () => ({
      available: true,
      interruptionDetected: false,
      notice: null,
    }),
  };

  return { recordsRepo, s3Service, stsService, imdsService };
}

describe('Tattvora Infrastructure Lab - Backend Unit Tests (Mocked AWS/DB)', () => {
  let server;
  let baseUrl;
  let sessionCookie;

  before(async () => {
    const config = makeTestConfig();
    const mocks = createMocks();
    const app = createApp({
      config,
      ...mocks,
      getInstanceInfo: () => ({ instanceId: 'i-0123456789abcdef0', availabilityZone: 'ap-south-1a', available: true }),
    });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('throws CONFIG_VALIDATION_ERROR on missing required configuration', () => {
    assert.throws(() => loadEnv({}), (err) => err.code === 'CONFIG_VALIDATION_ERROR');
  });

  it('GET /health is unauthenticated and returns lightweight ok status + instance header', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-tattvora-instance-id'), 'i-0123456789abcdef0');
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.instanceId, 'i-0123456789abcdef0');
  });

  it('rejects unauthenticated access to protected APIs', async () => {
    const res = await fetch(`${baseUrl}/api/rds/records`);
    assert.equal(res.status, 401);
  });

  it('authenticates valid user and sets HTTP-only session cookie', async () => {
    const bad = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrong' }),
    });
    assert.equal(bad.status, 401);

    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'test-password-123' }),
    });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('tattvora_session='));
    sessionCookie = setCookie.split(';')[0];
  });

  it('tests RDS connection and performs full CRUD lifecycle', async () => {
    const testRes = await fetch(`${baseUrl}/api/rds/test`, {
      method: 'POST',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(testRes.status, 200);
    const testBody = await testRes.json();
    assert.equal(testBody.connected, true);

    // Invalid input handling
    const invalidRes = await fetch(`${baseUrl}/api/rds/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ testName: '' }),
    });
    assert.equal(invalidRes.status, 400);

    // Create
    const createRes = await fetch(`${baseUrl}/api/rds/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({
        testName: 'Latency Probe',
        description: 'Multi-AZ test',
        category: 'benchmark',
        testValue: '4ms',
      }),
    });
    assert.equal(createRes.status, 201);
    const { record } = await createRes.json();
    assert.equal(record.test_name, 'Latency Probe');

    // Read
    const listRes = await fetch(`${baseUrl}/api/rds/records`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.total, 1);

    // Update
    const updRes = await fetch(`${baseUrl}/api/rds/records/${record.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({
        testName: 'Latency Probe v2',
        description: 'Updated',
        category: 'benchmark',
        testValue: '3ms',
      }),
    });
    assert.equal(updRes.status, 200);
    const updBody = await updRes.json();
    assert.equal(updBody.record.test_name, 'Latency Probe v2');

    // Delete
    const delRes = await fetch(`${baseUrl}/api/rds/records/${record.id}`, {
      method: 'DELETE',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(delRes.status, 200);
  });

  it('performs S3 presigned upload, list, download, and delete', async () => {
    const upRes = await fetch(`${baseUrl}/api/s3/presign-upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ fileName: 'report.json', contentType: 'application/json', fileSize: 512 }),
    });
    assert.equal(upRes.status, 200);
    const upBody = await upRes.json();
    assert.ok(upBody.url.includes('X-Amz-Signature=mock'));

    const listRes = await fetch(`${baseUrl}/api/s3/files`, { headers: { Cookie: sessionCookie } });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.files.length, 1);

    const dlRes = await fetch(`${baseUrl}/api/s3/presign-download?key=lab-uploads/sample.json`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(dlRes.status, 200);

    const delRes = await fetch(`${baseUrl}/api/s3/files?key=lab-uploads/sample.json`, {
      method: 'DELETE',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(delRes.status, 200);
  });

  it('verifies AWS connectivity (STS, S3, RDS, IMDSv2) and diagnostics', async () => {
    const connRes = await fetch(`${baseUrl}/api/connectivity/run`, { headers: { Cookie: sessionCookie } });
    assert.equal(connRes.status, 200);
    const connBody = await connRes.json();
    assert.equal(connBody.checks.length, 5);
    assert.ok(connBody.checks.every((c) => c.status === 'pass'));

    const diagRes = await fetch(`${baseUrl}/api/diagnostics`, { headers: { Cookie: sessionCookie } });
    assert.equal(diagRes.status, 200);
    const diagBody = await diagRes.json();
    assert.ok(diagBody.nodeVersion.startsWith('v'));
  });
});
