const express = require('express');
const { getDiagnosticsSnapshot } = require('../utils/metrics');
const { getRecentActivities } = require('../utils/activityLog');

function createOverviewRouter({ recordsRepo, s3Service, getInstanceInfo }) {
  const router = express.Router();

  router.get('/', async (_req, res) => {
    const diag = getDiagnosticsSnapshot();
    const instance = getInstanceInfo();

    const [rdsResult, s3Result] = await Promise.allSettled([
      recordsRepo.testConnection(),
      s3Service.checkBucketAccess(),
    ]);

    const rds =
      rdsResult.status === 'fulfilled'
        ? { connected: true, latencyMs: rdsResult.value.latencyMs, error: null }
        : { connected: false, latencyMs: null, error: rdsResult.reason?.message || 'Connection failed' };

    const s3 =
      s3Result.status === 'fulfilled'
        ? { connected: true, latencyMs: s3Result.value.responseTimeMs, bucket: s3Result.value.bucket, error: null }
        : { connected: false, latencyMs: null, error: s3Result.reason?.message || 'Bucket check failed' };

    res.json({
      timestamp: new Date().toISOString(),
      instance: {
        instanceId: instance.instanceId || diag.hostname,
        availabilityZone: instance.availabilityZone || 'unavailable',
        imdsAvailable: Boolean(instance.available),
      },
      health: {
        application: 'healthy',
        uptimeSeconds: diag.uptimeSeconds,
        ec2Status: instance.available ? 'healthy (IMDSv2)' : 'local/non-ec2',
      },
      rds,
      s3,
      metrics: {
        cpuLoad1m: diag.cpuLoadAvg[0],
        cpuCount: diag.cpuCount,
        memoryUsedPercent: diag.systemMemory.usedPercent,
        processRssMb: diag.processMemory.rssMb,
        avgResponseMs: diag.avgResponseMs,
      },
      recentActivity: getRecentActivities(15),
    });
  });

  return router;
}

module.exports = { createOverviewRouter };
