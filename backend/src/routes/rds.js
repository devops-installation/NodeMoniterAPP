const express = require('express');
const { recordActivity } = require('../utils/activityLog');

function createRdsRouter({ config, recordsRepo, getInstanceInfo }) {
  const router = express.Router();

  router.get('/status', async (_req, res) => {
    const meta = recordsRepo.getStatusMeta();
    try {
      const conn = await recordsRepo.testConnection();
      res.json({
        connected: true,
        endpoint: `${config.rds.host}:${config.rds.port}`,
        database: config.rds.database,
        username: config.rds.username,
        iamAuth: config.rds.iamAuth,
        ssl: config.rds.ssl,
        version: conn.version,
        latencyMs: conn.latencyMs,
        ...recordsRepo.getStatusMeta(),
      });
    } catch (err) {
      res.status(503).json({
        connected: false,
        endpoint: `${config.rds.host}:${config.rds.port}`,
        database: config.rds.database,
        username: config.rds.username,
        iamAuth: config.rds.iamAuth,
        ssl: config.rds.ssl,
        error: err.message,
        ...meta,
      });
    }
  });

  router.post('/test', async (_req, res) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const result = await recordsRepo.testConnection();
      recordActivity('RDS_TEST', `PostgreSQL connection verified (${result.latencyMs} ms)`, 'success', instanceId);
      res.json(result);
    } catch (err) {
      recordActivity('RDS_TEST', `PostgreSQL connection failed: ${err.message}`, 'error', instanceId);
      res.status(503).json({ connected: false, error: err.message });
    }
  });

  router.get('/records', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const { search = '', page = 1, pageSize = 10 } = req.query;
      const result = await recordsRepo.listRecords({ search, page, pageSize });
      recordActivity('RDS_READ', `Fetched ${result.records.length} of ${result.total} records`, 'success', instanceId);
      res.json(result);
    } catch (err) {
      recordActivity('RDS_READ', `Failed to fetch records: ${err.message}`, 'error', instanceId);
      next(err);
    }
  });

  router.post('/records', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    const { testName, description = '', category, testValue } = req.body || {};

    if (!testName || typeof testName !== 'string' || testName.trim().length === 0) {
      return res.status(400).json({ error: 'testName is required.' });
    }
    if (!category || typeof category !== 'string' || category.trim().length === 0) {
      return res.status(400).json({ error: 'category is required.' });
    }
    if (testValue === undefined || testValue === null || String(testValue).trim().length === 0) {
      return res.status(400).json({ error: 'testValue is required.' });
    }

    try {
      const created = await recordsRepo.createRecord({
        testName: testName.trim().slice(0, 120),
        description: String(description || '').trim().slice(0, 500),
        category: category.trim().slice(0, 60),
        testValue: String(testValue).trim().slice(0, 255),
        instanceId,
      });
      recordActivity('RDS_INSERT', `Inserted record "${created.test_name}" (id=${created.id})`, 'success', instanceId);
      res.status(201).json({ record: created });
    } catch (err) {
      recordActivity('RDS_INSERT', `Insert failed: ${err.message}`, 'error', instanceId);
      next(err);
    }
  });

  router.put('/records/:id', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid record ID.' });
    }

    const { testName, description = '', category, testValue } = req.body || {};
    if (!testName || !category || testValue === undefined || testValue === null) {
      return res.status(400).json({ error: 'testName, category, and testValue are required.' });
    }

    try {
      const updated = await recordsRepo.updateRecord(id, {
        testName: String(testName).trim().slice(0, 120),
        description: String(description || '').trim().slice(0, 500),
        category: String(category).trim().slice(0, 60),
        testValue: String(testValue).trim().slice(0, 255),
      });
      if (!updated) {
        return res.status(404).json({ error: 'Record not found.' });
      }
      recordActivity('RDS_UPDATE', `Updated record id=${id}`, 'success', instanceId);
      res.json({ record: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/records/:id', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid record ID.' });
    }

    try {
      const deleted = await recordsRepo.deleteRecord(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Record not found.' });
      }
      recordActivity('RDS_DELETE', `Deleted record id=${id}`, 'success', instanceId);
      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createRdsRouter };
