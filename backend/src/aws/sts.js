const { STSClient, GetCallerIdentityCommand } = require('@aws-sdk/client-sts');

function createStsService(region, clientOverride = null) {
  const client = clientOverride || new STSClient({ region });

  async function getCallerIdentity() {
    const start = Date.now();
    const res = await client.send(new GetCallerIdentityCommand({}));
    return {
      accountId: res.Account,
      arn: res.Arn,
      userId: res.UserId,
      region,
      responseTimeMs: Date.now() - start,
    };
  }

  return { getCallerIdentity };
}

module.exports = { createStsService };
