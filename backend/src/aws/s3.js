const {
  S3Client,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

function createS3Service(config, clientOverride = null, presignerOverride = null) {
  const client = clientOverride || new S3Client({ region: config.awsRegion });
  const signUrl = presignerOverride || getSignedUrl;
  const bucket = config.s3BucketName;
  const maxBytes = config.s3MaxFileSizeMb * 1024 * 1024;

  async function checkBucketAccess() {
    const start = Date.now();
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return {
      connected: true,
      bucket,
      region: config.awsRegion,
      responseTimeMs: Date.now() - start,
    };
  }

  async function listObjects({ prefix = '', continuationToken = undefined, maxKeys = 25 } = {}) {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix || undefined,
        ContinuationToken: continuationToken || undefined,
        MaxKeys: Math.min(Number(maxKeys) || 25, 100),
      })
    );

    const files = (res.Contents || []).map((obj) => ({
      key: obj.Key,
      name: obj.Key.split('/').pop() || obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified ? new Date(obj.LastModified).toISOString() : null,
      eTag: obj.ETag ? obj.ETag.replace(/"/g, '') : null,
    }));

    return {
      bucket,
      files,
      isTruncated: Boolean(res.IsTruncated),
      nextContinuationToken: res.NextContinuationToken || null,
      keyCount: res.KeyCount || files.length,
    };
  }

  function validateUploadRequest({ fileName, contentType, fileSize }) {
    if (!fileName || typeof fileName !== 'string' || fileName.includes('..') || fileName.startsWith('/')) {
      const err = new Error('Invalid file name.');
      err.status = 400;
      throw err;
    }
    if (!contentType || !config.s3AllowedContentTypes.includes(contentType)) {
      const err = new Error(`Unsupported content type: ${contentType}. Allowed: ${config.s3AllowedContentTypes.join(', ')}`);
      err.status = 400;
      throw err;
    }
    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > maxBytes) {
      const err = new Error(`File size must be between 1 byte and ${config.s3MaxFileSizeMb} MB.`);
      err.status = 400;
      throw err;
    }
  }

  async function createPresignedUploadUrl({ fileName, contentType, fileSize }) {
    validateUploadRequest({ fileName, contentType, fileSize });
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `lab-uploads/${Date.now()}-${safeName}`;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });
    const url = await signUrl(client, command, { expiresIn: 300 });
    return { url, key, bucket, expiresInSeconds: 300 };
  }

  async function createPresignedDownloadUrl(key) {
    if (!key || typeof key !== 'string') {
      const err = new Error('Object key is required.');
      err.status = 400;
      throw err;
    }
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    const url = await signUrl(client, command, { expiresIn: 300 });
    return { url, key, bucket, expiresInSeconds: 300 };
  }

  async function deleteObject(key) {
    if (!key || typeof key !== 'string') {
      const err = new Error('Object key is required.');
      err.status = 400;
      throw err;
    }
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return { deleted: true, key, bucket };
  }

  return {
    checkBucketAccess,
    listObjects,
    validateUploadRequest,
    createPresignedUploadUrl,
    createPresignedDownloadUrl,
    deleteObject,
  };
}

module.exports = { createS3Service };
