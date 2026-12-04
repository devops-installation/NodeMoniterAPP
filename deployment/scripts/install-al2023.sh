#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/tattvora-infrastructure-lab"
ENV_DIR="/etc/tattvora-lab"

echo "[Tattvora] Installing Node.js 20 and runtime tools on Amazon Linux 2023..."
dnf update -y
dnf install -y nodejs20 npm unzip curl

if ! id -u tattvora >/dev/null 2>&1; then
  useradd --system --no-create-home --shell /sbin/nologin tattvora
fi

mkdir -p "${APP_DIR}" "${ENV_DIR}"
chown -R tattvora:tattvora "${APP_DIR}"
chmod 750 "${ENV_DIR}"

echo "[Tattvora] Installing backend production dependencies..."
cd "${APP_DIR}/backend"
npm ci --omit=dev

echo "[Tattvora] Downloading AWS RDS global CA bundle..."
mkdir -p /etc/pki/tls/certs
curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -o /etc/pki/tls/certs/rds-ca-bundle.pem
chmod 644 /etc/pki/tls/certs/rds-ca-bundle.pem

echo "[Tattvora] Installing systemd service..."
cp "${APP_DIR}/deployment/systemd/tattvora-lab.service" /etc/systemd/system/tattvora-lab.service
systemctl daemon-reload
systemctl enable tattvora-lab.service
systemctl restart tattvora-lab.service

echo "[Tattvora] Verifying local /health endpoint..."
sleep 2
curl -fsS http://127.0.0.1:3000/health
echo ""
echo "[Tattvora] Installation complete."
