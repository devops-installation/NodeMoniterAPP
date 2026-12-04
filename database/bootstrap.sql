-- ==============================================================================
-- Tattvora Infrastructure Lab - PostgreSQL IAM User Bootstrap
-- ==============================================================================
-- Run once as the RDS master user from a private Session Manager host.
-- Enables IAM database authentication for the application's least-privilege user.
-- ==============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'tattvora_iam_user') THEN
    CREATE USER tattvora_iam_user WITH LOGIN;
  END IF;
END
$$;

GRANT rds_iam TO tattvora_iam_user;
GRANT CONNECT ON DATABASE tattvora_lab TO tattvora_iam_user;
GRANT USAGE ON SCHEMA public TO tattvora_iam_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tattvora_iam_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO tattvora_iam_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tattvora_iam_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO tattvora_iam_user;
