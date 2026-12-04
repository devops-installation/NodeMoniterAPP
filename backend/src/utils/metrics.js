const os = require('os');

const startedAt = new Date().toISOString();
let requestCount = 0;
let errorCount = 0;
let totalLatencyMs = 0;

function recordRequest(durationMs, isError = false) {
  requestCount += 1;
  totalLatencyMs += durationMs;
  if (isError) {
    errorCount += 1;
  }
}

function getDiagnosticsSnapshot() {
  const mem = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const avgResponseMs = requestCount > 0 ? Number((totalLatencyMs / requestCount).toFixed(2)) : 0;

  return {
    startedAt,
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    platform: `${os.type()} ${os.release()} (${os.arch()})`,
    hostname: os.hostname(),
    requestCount,
    errorCount,
    avgResponseMs,
    processMemory: {
      rssMb: Number((mem.rss / 1048576).toFixed(2)),
      heapUsedMb: Number((mem.heapUsed / 1048576).toFixed(2)),
      heapTotalMb: Number((mem.heapTotal / 1048576).toFixed(2)),
    },
    systemMemory: {
      totalMb: Number((totalMem / 1048576).toFixed(2)),
      freeMb: Number((freeMem / 1048576).toFixed(2)),
      usedPercent: Number(((usedMem / totalMem) * 100).toFixed(2)),
    },
    cpuLoadAvg: os.loadavg().map((v) => Number(v.toFixed(2))),
    cpuCount: os.cpus().length,
  };
}

module.exports = {
  recordRequest,
  getDiagnosticsSnapshot,
};
