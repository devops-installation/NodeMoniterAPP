# Architecture Overview

## Target AWS Topology (`ap-south-1`)
- **Ingress**: Internet-facing Application Load Balancer (ALB) forwarding HTTP/HTTPS to Target Group on port `3000`.
- **Health Check**: `GET /health` (unauthenticated, lightweight, does not depend on RDS or S3).
- **Compute**: Auto Scaling Group of Amazon Linux 2023 **EC2 Spot Instances** across two private subnets (`ap-south-1a`, `ap-south-1b`).
- **Outbound Egress**: NAT Gateway for `npm ci` and AWS APIs (or VPC endpoints for S3/STS/Secrets Manager).
- **Database**: Amazon RDS PostgreSQL Multi-AZ using **IAM Database Authentication** and **TLS** (`rds-ca-bundle.pem`).
- **Storage**: Dedicated private Amazon S3 bucket accessed via EC2 IAM instance profile and presigned URLs.

## Multi-Instance & Spot Compatibility
- **Stateless**: Sessions use HMAC-SHA256 signed HTTP-only cookies (`tattvora_session`). No sticky sessions or local session files are required.
- **Instance Identification**: Every response includes `X-Tattvora-Instance-Id` and `X-Tattvora-AZ` headers.
- **Graceful Shutdown**: `SIGTERM` and `SIGINT` stop accepting new connections, drain in-flight requests, and close the `pg` pool cleanly.
