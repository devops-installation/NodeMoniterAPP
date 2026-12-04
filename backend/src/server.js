require('dotenv').config();
const os = require('os');
const { loadEnv } = require('./config/env');
const logger = require('./utils/logger');
const { createDatabasePool } = require('./database/pool');
const { createRecordsRepo } = require('./database/recordsRepo');
const { createS3Service } = require('./aws/s3');
const { createStsService } = require('./aws/sts');
const imdsService = require('./aws/imds');
const { createApp } = require('./app');

async function start() {
  let config;
  try {
    config = loadEnv(process.env);
  } catch (err) {
    logger.error('Configuration validation failed', { error: err.message });
    process.exit(1);
  }

  let cachedInstanceInfo = {
    instanceId: os.hostname(),
    availabilityZone: null,
    available: false,
  };

  // Fetch IMDSv2 metadata in background at startup
  imdsService.getInstanceMetadata().then((meta) => {
    if (meta.available) {
      cachedInstanceInfo = meta;
      logger.info('EC2 IMDSv2 metadata loaded', {
        instanceId: meta.instanceId,
        availabilityZone: meta.availabilityZone,
        lifecycle: meta.lifecycle,
      });
    } else {
      logger.warn('EC2 IMDSv2 unavailable (running outside EC2 or IMDSv2 disabled)', {
        reason: meta.reason,
      });
    }
  });

  const pool = createDatabasePool(config);
  const recordsRepo = createRecordsRepo(pool);
  const s3Service = createS3Service(config);
  const stsService = createStsService(config.awsRegion);

  const app = createApp({
    config,
    recordsRepo,
    s3Service,
    stsService,
    imdsService,
    getInstanceInfo: () => cachedInstanceInfo,
  });

  const server = app.listen(config.port, config.host, () => {
    logger.info('Tattvora Infrastructure Lab server started', {
      port: config.port,
      host: config.host,
      region: config.awsRegion,
      nodeEnv: config.nodeEnv,
    });
  });

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.warn('Graceful shutdown initiated', { signal });

    server.close(async () => {
      try {
        await pool.end();
        logger.info('Database pool closed cleanly');
      } catch (err) {
        logger.error('Error closing database pool', { error: err.message });
      }
      process.exit(0);
    });

    // Force exit if connections hang beyond 10s
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
