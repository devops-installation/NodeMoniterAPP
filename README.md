# Tattvora Infrastructure Lab

A stateless, production-grade AWS infrastructure testing and diagnostics web application built for **Tattvora**. Designed to run on private Amazon Linux 2023 EC2 Spot instances behind an internet-facing Application Load Balancer (ALB) in `ap-south-1` (Mumbai).

## Features
- **Overview Dashboard**: Live EC2, RDS, S3, and process metrics plus per-instance recent activity.
- **EC2 Monitoring (IMDSv2)**: Instance identity, AZ, VPC/Subnet, Spot lifecycle, and Spot interruption notice detection.
- **RDS PostgreSQL**: Temporary IAM authentication tokens (`@aws-sdk/rds-signer`), TLS with CA bundle verification, and full CRUD + search/pagination.
- **S3 File Manager**: Private bucket operations using short-lived presigned URLs for direct browser-to-S3 uploads and downloads.
- **AWS Connectivity**: Individual live checks for STS `GetCallerIdentity`, S3 `HeadBucket`, RDS SQL query, IMDSv2, and `/health`.
- **Application Diagnostics**: Node.js runtime telemetry, request/error counters, and redacted structured logs.
- **Security**: Stateless HMAC-SHA256 HTTP-only cookie sessions, Helmet security headers, rate-limited login, and parameterized SQL.

## Quick Start (Local Development)
1. Copy `.env.example` to `.env` and fill in local values.
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Build frontend & run tests:
   ```bash
   npm run build
   npm test
   ```
4. Start backend:
   ```bash
   npm start
   ```

## Documentation
- [Architecture](docs/architecture.md)
- [Deployment Guide (Amazon Linux 2023 & SSM)](docs/deployment.md)
- [IAM Permissions (Least Privilege)](docs/iam-permissions.md)
- [Database Setup (RDS IAM Auth + TLS)](docs/database-setup.md)
- [S3 Setup](docs/s3-setup.md)
- [Troubleshooting](docs/troubleshooting.md)
