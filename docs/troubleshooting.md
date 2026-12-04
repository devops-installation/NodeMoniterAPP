# Troubleshooting Guide

- **502 Bad Gateway from ALB**: Check `sudo systemctl status tattvora-lab.service` and `curl http://127.0.0.1:3000/health`.
- **RDS Connection Timeout**: Verify security group allows port `5432` from the EC2 security group, and `rds-ca-bundle.pem` exists.
- **IAM Auth Failed**: Confirm `rds_iam` role is granted to `tattvora_iam_user` and `rds-db:connect` ARN matches the RDS `DbiResourceId`.
- **S3 Upload Fails in Browser**: Verify bucket CORS allows `PUT` from the ALB domain.
