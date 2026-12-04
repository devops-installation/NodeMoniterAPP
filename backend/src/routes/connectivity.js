const express = require('express');
const { recordActivity } = require('../utils/activityLog');

function createConnectivityRouter({ stsService, s3Service, recordsRepo, imdsService, getInstanceInfo }) {
  const router = express.Router();

  router.get('/run', async (_req, res) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    const timestamp = new Date().toISOString();

    const [stsRes, s3Res, rdsRes, imdsRes] = await Promise.allSettled([
      stsService.getCallerIdentity(),
      s3Service.checkBucketAccess(),
      recordsRepo.testConnection(),
      imdsService.getInstanceMetadata(),
    ]);

    const checks = [
      stsRes.status === 'fulfilled'
        ? {
            name: 'AWS Identity & STS',
            status: 'pass',
            responseTimeMs: stsRes.value.responseTimeMs,
            lastTested: timestamp,
            details: stsRes.value,
          }
        : {
            name: 'AWS Identity & STS',
            status: 'fail',
            responseTimeMs: null,
            lastTested: timestamp,
            error: stsRes.reason?.message || 'STS GetCallerIdentity failed',
          },
      s3Res.status === 'fulfilled'
        ? {
            name: 'S3 Bucket Access',
            status: 'pass',
            responseTimeMs: s3Res.value.responseTimeMs,
            lastTested: timestamp,
            details: { bucket: s3Res.value.bucket, region: s3Res.value.region },
          }
        : {
            name: 'S3 Bucket Access',
            status: 'fail',
            responseTimeMs: null,
            lastTested: timestamp,
            error: s3Res.reason?.message || 'S3 HeadBucket failed',
          },
      rdsRes.status === 'fulfilled'
        ? {
            name: 'RDS PostgreSQL Connectivity',
            status: 'pass',
            responseTimeMs: rdsRes.value.latencyMs,
            lastTested: timestamp,
            details: { version: rdsRes.value.version },
          }
        : {
            name: 'RDS PostgreSQL Connectivity',
            status: 'fail',
            responseTimeMs: null,
            lastTested: timestamp,
            error: rdsRes.reason?.message || 'RDS query failed',
          },
      imdsRes.status === 'fulfilled' && imdsRes.value.available
        ? {
            name: 'EC2 Metadata (IMDSv2)',
            status: 'pass',
            responseTimeMs: imdsRes.value.responseTimeMs,
            lastTested: timestamp,
            details: {
              instanceId: imdsRes.value.instanceId,
              availabilityZone: imdsRes.value.availabilityZone,
              lifecycle: imdsRes.value.lifecycle,
            },
          }
        : {
            name: 'EC2 Metadata (IMDSv2)',
            status: 'warn',
            responseTimeMs: imdsRes.status === 'fulfilled' ? imdsRes.value.responseTimeMs : null,
            lastTested: timestamp,
            error: imdsRes.status === 'fulfilled' ? imdsRes.value.reason : imdsRes.reason?.message,
          },
      {
        name: 'Application Health',
        status: 'pass',
        responseTimeMs: 1,
        lastTested: timestamp,
        details: { uptimeSeconds: Math.floor(process.uptime()) },
      },
    ];

    const passed = checks.filter((c) => c.status === 'pass').length;
    recordActivity('CONNECTIVITY_TEST', `Executed connectivity suite: ${passed}/${checks.length} passed`, 'success', instanceId);

    res.json({ timestamp, checks });
  });

  return router;
}

module.exports = { createConnectivityRouter };
