const os = require('os');

function instanceHeaderMiddleware(getInstanceInfo) {
  return (req, res, next) => {
    const info = getInstanceInfo();
    res.setHeader('X-Tattvora-Instance-Id', info.instanceId || os.hostname());
    if (info.availabilityZone) {
      res.setHeader('X-Tattvora-AZ', info.availabilityZone);
    }
    next();
  };
}

module.exports = { instanceHeaderMiddleware };
