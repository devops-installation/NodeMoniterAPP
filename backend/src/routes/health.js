const express = require('express');
const os = require('os');

function createHealthRouter(getInstanceInfo) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    const info = getInstanceInfo();
    res.status(200).json({
      status: 'ok',
      service: 'tattvora-infrastructure-lab',
      instanceId: info.instanceId || os.hostname(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}

module.exports = { createHealthRouter };
