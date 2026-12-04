const logger = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  logger.error('Unhandled request error', {
    method: req.method,
    path: req.originalUrl,
    status,
    error: err.message,
  });

  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { errorHandler };
