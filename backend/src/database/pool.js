const fs = require('fs');
const { Pool } = require('pg');
const { Signer } = require('@aws-sdk/rds-signer');

function createDatabasePool(config, PoolClass = Pool, SignerClass = Signer) {
  let sslConfig = false;
  if (config.rds.ssl) {
    let ca;
    if (config.rds.caBundle && fs.existsSync(config.rds.caBundle)) {
      ca = fs.readFileSync(config.rds.caBundle, 'utf8');
    }
    sslConfig = {
      rejectUnauthorized: true,
      ...(ca ? { ca } : {}),
    };
  }

  let passwordProvider = config.rds.password;
  if (config.rds.iamAuth) {
    const signer = new SignerClass({
      hostname: config.rds.host,
      port: config.rds.port,
      username: config.rds.username,
      region: config.awsRegion,
    });
    // pg calls password() each time a new physical connection is established,
    // ensuring fresh IAM auth tokens and clean handling of token expiration.
    passwordProvider = async () => signer.getAuthToken();
  }

  const pool = new PoolClass({
    host: config.rds.host,
    port: config.rds.port,
    database: config.rds.database,
    user: config.rds.username,
    password: passwordProvider,
    ssl: sslConfig,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  return pool;
}

module.exports = { createDatabasePool };
