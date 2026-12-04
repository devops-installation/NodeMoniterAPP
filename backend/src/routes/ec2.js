const express = require('express');
const os = require('os');
const fs = require('fs');

function getDiskStats() {
  try {
    if (typeof fs.statfsSync === 'function') {
      const stats = fs.statfsSync(process.platform === 'win32' ? 'C:\\' : '/');
      const totalBytes = stats.blocks * stats.bsize;
      const freeBytes = stats.bfree * stats.bsize;
      const usedBytes = totalBytes - freeBytes;
      return {
        available: true,
        totalGb: Number((totalBytes / 1073741824).toFixed(2)),
        freeGb: Number((freeBytes / 1073741824).toFixed(2)),
        usedPercent: totalBytes > 0 ? Number(((usedBytes / totalBytes) * 100).toFixed(2)) : 0,
      };
    }
  } catch (_) {
    // fallback below
  }
  return { available: false, totalGb: null, freeGb: null, usedPercent: null };
}

function createEc2Router({ imdsService }) {
  const router = express.Router();

  router.get('/metadata', async (_req, res) => {
    const meta = await imdsService.getInstanceMetadata();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memUsedPercent = Number((((totalMem - freeMem) / totalMem) * 100).toFixed(2));

    res.json({
      imds: meta,
      system: {
        hostname: os.hostname(),
        operatingSystem: `${os.type()} ${os.release()} (${os.arch()})`,
        instanceUptimeSeconds: Math.floor(os.uptime()),
        processUptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
        cpuCount: os.cpus().length,
        loadAverage: os.loadavg().map((n) => Number(n.toFixed(2))),
        memory: {
          totalMb: Number((totalMem / 1048576).toFixed(2)),
          freeMb: Number((freeMem / 1048576).toFixed(2)),
          usedPercent: memUsedPercent,
        },
        disk: getDiskStats(),
      },
      multiInstanceNote:
        'Requests behind the Application Load Balancer may be served by any healthy EC2 instance in the Auto Scaling Group. Metrics shown here reflect the specific instance that handled this HTTP request.',
    });
  });

  router.get('/spot', async (_req, res) => {
    const [meta, spot] = await Promise.all([
      imdsService.getInstanceMetadata(),
      imdsService.getSpotInterruptionNotice(),
    ]);
    res.json({
      instanceId: meta.instanceId || os.hostname(),
      lifecycle: meta.lifecycle,
      isSpot: meta.isSpot,
      ...spot,
    });
  });

  return router;
}

module.exports = { createEc2Router };
