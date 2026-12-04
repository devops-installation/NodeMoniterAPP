# Database Setup (RDS PostgreSQL + IAM Auth + TLS)

1. Connect to RDS as the master user from a private EC2 instance via SSM Session Manager.
2. Run `database/migrations/001_init_lab_tables.sql` to create `lab_test_records`.
3. Run `database/bootstrap.sql` to create `tattvora_iam_user` with `GRANT rds_iam`.
4. Ensure `RDS_IAM_AUTH=true`, `RDS_SSL=true`, and `RDS_CA_BUNDLE=/etc/pki/tls/certs/rds-ca-bundle.pem` are set in `/etc/tattvora-lab/tattvora-lab.env`.
