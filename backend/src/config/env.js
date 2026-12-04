const path = require('path');

function loadEnv(envObj = process.env) {
  const required = [
    'AWS_REGION',
    'S3_BUCKET_NAME',
    'RDS_HOST',
    'RDS_DATABASE',
    'RDS_USERNAME',
    'DASHBOARD_USER',
    'SESSION_SECRET',
  ];

  // Either DASHBOARD_AUTH_SECRET or AUTH_SECRETS_MANAGER_ID must be set
  const missing = required.filter((key) => !envObj[key] || String(envObj[key]).trim() === '');
  if (!envObj.DASHBOARD_AUTH_SECRET && !envObj.AUTH_SECRETS_MANAGER_ID) {
    missing.push('DASHBOARD_AUTH_SECRET (or AUTH_SECRETS_MANAGER_ID)');
  }

  if (missing.length > 0) {
    const err = new Error(
      `Missing required environment configuration: ${missing.join(', ')}. ` +
      'Refer to .env.example for required variables.'
    );
    err.code = 'CONFIG_VALIDATION_ERROR';
    err.missingKeys = missing;
    throw err;
  }

  const allowedTypes = (
    envObj.S3_ALLOWED_CONTENT_TYPES ||
    'text/plain,application/pdf,text/csv,application/json,image/png,image/jpeg,application/zip'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    nodeEnv: envObj.NODE_ENV || 'production',
    port: Number(envObj.PORT || 3000),
    host: envObj.HOST || '0.0.0.0',
    appName: envObj.APP_NAME || 'Tattvora Infrastructure Lab',
    awsRegion: envObj.AWS_REGION,
    s3BucketName: envObj.S3_BUCKET_NAME,
    s3MaxFileSizeMb: Number(envObj.S3_MAX_FILE_SIZE_MB || 25),
    s3AllowedContentTypes: allowedTypes,
    rds: {
      host: envObj.RDS_HOST,
      port: Number(envObj.RDS_PORT || 5432),
      database: envObj.RDS_DATABASE,
      username: envObj.RDS_USERNAME,
      iamAuth: String(envObj.RDS_IAM_AUTH || 'true').toLowerCase() === 'true',
      ssl: String(envObj.RDS_SSL || 'true').toLowerCase() === 'true',
      caBundle: envObj.RDS_CA_BUNDLE || '/etc/pki/tls/certs/rds-ca-bundle.pem',
      password: envObj.RDS_PASSWORD || undefined,
    },
    auth: {
      user: envObj.DASHBOARD_USER,
      secret: envObj.DASHBOARD_AUTH_SECRET,
      sessionSecret: envObj.SESSION_SECRET,
      cookieSecure: String(envObj.COOKIE_SECURE || (envObj.NODE_ENV === 'production' ? 'true' : 'false')).toLowerCase() === 'true',
      secretsManagerId: envObj.AUTH_SECRETS_MANAGER_ID || null,
    },
    frontendDistPath: path.resolve(__dirname, '../../../frontend/dist'),
  };
}

module.exports = { loadEnv };
