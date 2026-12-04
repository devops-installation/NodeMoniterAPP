const REDACT_KEYS = new Set([
  'password',
  'secret',
  'token',
  'authorization',
  'cookie',
  'sessionsecret',
  'dashboard_auth_secret',
  'accesskeyid',
  'secretaccesskey',
  'sessiontoken',
]);

const MAX_LOG_BUFFER = 200;
const recentLogs = [];

function redact(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object') {
      out[k] = redact(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function log(level, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
  };
  recentLogs.unshift(entry);
  if (recentLogs.length > MAX_LOG_BUFFER) {
    recentLogs.pop();
  }
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

module.exports = {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
  getRecentLogs: (limit = 50) => recentLogs.slice(0, limit),
};
