#!/usr/bin/env bash
# ==============================================================================
# EC2 user_data template for Amazon Linux 2023 Spot Instances
# Downloads the prebuilt ZIP from a private S3 deployment bucket using the
# EC2 IAM instance role, installs dependencies via NAT Gateway, and starts systemd.
# ==============================================================================
exec > >(tee /var/log/tattvora-user-data.log | logger -t user-data -s 2>/dev/console) 2>&1
set -euo pipefail

DEPLOY_BUCKET="${DEPLOY_BUCKET:-tattvora-lab-deployments}"
DEPLOY_KEY="${DEPLOY_KEY:-tattvora-infrastructure-lab.zip}"
APP_DIR="/opt/tattvora-infrastructure-lab"

echo "[user_data] Starting Tattvora Infrastructure Lab bootstrap..."
dnf install -y awscli unzip nodejs20 npm curl

mkdir -p "${APP_DIR}"
aws s3 cp "s3://${DEPLOY_BUCKET}/${DEPLOY_KEY}" /tmp/tattvora-lab.zip
unzip -oq /tmp/tattvora-lab.zip -d "${APP_DIR}"
rm -f /tmp/tattvora-lab.zip

bash "${APP_DIR}/deployment/scripts/install-al2023.sh"
echo "[user_data] Bootstrap completed successfully."
