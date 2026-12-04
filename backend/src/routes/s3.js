const express = require('express');
const { recordActivity } = require('../utils/activityLog');

function createS3Router({ s3Service, config, getInstanceInfo }) {
  const router = express.Router();

  router.get('/config', (_req, res) => {
    res.json({
      bucket: config.s3BucketName,
      region: config.awsRegion,
      maxFileSizeMb: config.s3MaxFileSizeMb,
      allowedContentTypes: config.s3AllowedContentTypes,
    });
  });

  router.get('/files', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const { prefix = '', continuationToken = '', maxKeys = 25 } = req.query;
      const result = await s3Service.listObjects({
        prefix,
        continuationToken: continuationToken || undefined,
        maxKeys,
      });
      res.json(result);
    } catch (err) {
      recordActivity('S3_LIST', `S3 list failed: ${err.message}`, 'error', instanceId);
      next(err);
    }
  });

  router.post('/presign-upload', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const { fileName, contentType, fileSize } = req.body || {};
      const result = await s3Service.createPresignedUploadUrl({
        fileName,
        contentType,
        fileSize: Number(fileSize),
      });
      recordActivity('S3_UPLOAD', `Generated presigned upload URL for ${fileName}`, 'success', instanceId);
      res.json(result);
    } catch (err) {
      recordActivity('S3_UPLOAD', `Upload presign failed: ${err.message}`, 'error', instanceId);
      next(err);
    }
  });

  router.get('/presign-download', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const { key } = req.query;
      const result = await s3Service.createPresignedDownloadUrl(key);
      recordActivity('S3_DOWNLOAD', `Generated presigned download URL for ${key}`, 'success', instanceId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/files', async (req, res, next) => {
    const instanceId = getInstanceInfo().instanceId || 'local';
    try {
      const key = req.query.key || req.body?.key;
      const result = await s3Service.deleteObject(key);
      recordActivity('S3_DELETE', `Deleted object ${key}`, 'success', instanceId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createS3Router };
