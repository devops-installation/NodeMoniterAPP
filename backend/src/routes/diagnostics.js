const express = require('express');
const { getDiagnosticsSnapshot } = require('../utils/metrics');
const logger = require('../utils/logger');

function createDiagnosticsRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json({
      ...getDiagnosticsSnapshot(),
      recentLogs: logger.getRecentLogs(50),
    });
  });

  return router;
}

module.exports = { createDiagnosticsRouter };
