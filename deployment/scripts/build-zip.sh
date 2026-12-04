#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
OUT_ZIP="${ROOT_DIR}/tattvora-infrastructure-lab.zip"

echo "Building frontend production bundle..."
cd "${ROOT_DIR}/frontend"
npm install
npm run build

STAGE_DIR="$(mktemp -d)"
trap 'rm -rf "${STAGE_DIR}"' EXIT

mkdir -p "${STAGE_DIR}/frontend"
cp -r "${ROOT_DIR}/backend" "${STAGE_DIR}/"
rm -rf "${STAGE_DIR}/backend/node_modules"
cp -r "${ROOT_DIR}/frontend/dist" "${STAGE_DIR}/frontend/dist"
cp -r "${ROOT_DIR}/database" "${STAGE_DIR}/"
cp -r "${ROOT_DIR}/deployment" "${STAGE_DIR}/"
cp "${ROOT_DIR}/.env.example" "${STAGE_DIR}/"

cd "${STAGE_DIR}"
zip -qr "${OUT_ZIP}" .
echo "Created deployment artifact: ${OUT_ZIP}"
