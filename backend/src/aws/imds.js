const http = require('http');

const IMDS_HOST = '169.254.169.254';

function imdsRequest(method, path, headers = {}, timeoutMs = 1000) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: IMDS_HOST,
        port: 80,
        path,
        method,
        headers,
        timeout: timeoutMs,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode, body: data });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('IMDSv2 request timed out'));
    });
    req.on('error', reject);
    req.end();
  });
}

async function getImdsToken() {
  const res = await imdsRequest('PUT', '/latest/api/token', {
    'X-aws-ec2-metadata-token-ttl-seconds': '21600',
  });
  if (res.statusCode !== 200 || !res.body) {
    throw new Error(`IMDSv2 token request failed with status ${res.statusCode}`);
  }
  return res.body;
}

async function fetchMeta(token, path) {
  const res = await imdsRequest('GET', `/latest/meta-data/${path}`, {
    'X-aws-ec2-metadata-token': token,
  });
  if (res.statusCode === 404) return null;
  if (res.statusCode !== 200) {
    throw new Error(`IMDSv2 metadata ${path} returned ${res.statusCode}`);
  }
  return res.body.trim();
}

async function getInstanceMetadata() {
  const start = Date.now();
  try {
    const token = await getImdsToken();
    const [
      instanceId,
      instanceType,
      availabilityZone,
      region,
      privateIp,
      lifecycle,
      macs,
    ] = await Promise.all([
      fetchMeta(token, 'instance-id'),
      fetchMeta(token, 'instance-type'),
      fetchMeta(token, 'placement/availability-zone'),
      fetchMeta(token, 'placement/region'),
      fetchMeta(token, 'local-ipv4'),
      fetchMeta(token, 'instance-life-cycle'),
      fetchMeta(token, 'network/interfaces/macs/'),
    ]);

    let vpcId = null;
    let subnetId = null;
    if (macs) {
      const firstMac = macs.split('\n')[0].replace('/', '').trim();
      if (firstMac) {
        [vpcId, subnetId] = await Promise.all([
          fetchMeta(token, `network/interfaces/macs/${firstMac}/vpc-id`),
          fetchMeta(token, `network/interfaces/macs/${firstMac}/subnet-id`),
        ]);
      }
    }

    return {
      available: true,
      responseTimeMs: Date.now() - start,
      instanceId,
      instanceType,
      availabilityZone,
      region,
      privateIp,
      vpcId,
      subnetId,
      lifecycle: lifecycle || 'unknown',
      isSpot: lifecycle === 'spot',
    };
  } catch (err) {
    return {
      available: false,
      responseTimeMs: Date.now() - start,
      reason: err.message,
      instanceId: null,
      instanceType: null,
      availabilityZone: null,
      region: null,
      privateIp: null,
      vpcId: null,
      subnetId: null,
      lifecycle: 'unavailable',
      isSpot: false,
    };
  }
}

async function getSpotInterruptionNotice() {
  try {
    const token = await getImdsToken();
    const action = await fetchMeta(token, 'spot/instance-action');
    if (!action) {
      return {
        available: true,
        interruptionDetected: false,
        notice: null,
      };
    }
    let parsed = action;
    try {
      parsed = JSON.parse(action);
    } catch (_) {
      // keep raw string
    }
    return {
      available: true,
      interruptionDetected: true,
      notice: parsed,
    };
  } catch (err) {
    return {
      available: false,
      interruptionDetected: false,
      notice: null,
      reason: err.message,
    };
  }
}

module.exports = {
  getInstanceMetadata,
  getSpotInterruptionNotice,
};
