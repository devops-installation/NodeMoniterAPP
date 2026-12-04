const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const { requireAuth } = require('./middleware/auth');
const { instanceHeaderMiddleware } = require('./middleware/instanceHeader');
const { errorHandler } = require('./middleware/errorHandler');
const { recordRequest } = require('./utils/metrics');

const { createHealthRouter } = require('./routes/health');
const { createAuthRouter } = require('./routes/auth');
const { createOverviewRouter } = require('./routes/overview');
const { createEc2Router } = require('./routes/ec2');
const { createRdsRouter } = require('./routes/rds');
const { createS3Router } = require('./routes/s3');
const { createConnectivityRouter } = require('./routes/connectivity');
const { createDiagnosticsRouter } = require('./routes/diagnostics');

function createApp({
  config,
  recordsRepo,
  s3Service,
  stsService,
  imdsService,
  getInstanceInfo = () => ({ instanceId: 'local', availabilityZone: null, available: false }),
}) {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", `https://*.s3.${config.awsRegion}.amazonaws.com`, `https://s3.${config.awsRegion}.amazonaws.com`],
        },
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(instanceHeaderMiddleware(getInstanceInfo));

  // Request latency & error metrics
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      recordRequest(Date.now() - start, res.statusCode >= 500);
    });
    next();
  });

  // Unauthenticated lightweight ALB health check
  app.use('/health', createHealthRouter(getInstanceInfo));

  // Authentication endpoints
  app.use('/api/auth', createAuthRouter(config));

  // Protected dashboard APIs
  const authGuard = requireAuth(config);
  app.use('/api/overview', authGuard, createOverviewRouter({ recordsRepo, s3Service, getInstanceInfo }));
  app.use('/api/ec2', authGuard, createEc2Router({ imdsService }));
  app.use('/api/rds', authGuard, createRdsRouter({ config, recordsRepo, getInstanceInfo }));
  app.use('/api/s3', authGuard, createS3Router({ s3Service, config, getInstanceInfo }));
  app.use('/api/connectivity', authGuard, createConnectivityRouter({ stsService, s3Service, recordsRepo, imdsService, getInstanceInfo }));
  app.use('/api/diagnostics', authGuard, createDiagnosticsRouter());

  // Serve built React frontend in production
  if (config.frontendDistPath && fs.existsSync(config.frontendDistPath)) {
    app.use(express.static(config.frontendDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/health') return next();
      return res.sendFile(path.join(config.frontendDistPath, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
