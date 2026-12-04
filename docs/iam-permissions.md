# Least-Privilege IAM Permissions

Attach these permissions to the **EC2 Instance Profile Role** (never use `AdministratorAccess` or IAM user access keys):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "StsIdentityCheck",
      "Effect": "Allow",
      "Action": "sts:GetCallerIdentity",
      "Resource": "*"
    },
    {
      "Sid": "S3LabBucketAccess",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::<S3_BUCKET_NAME>"
    },
    {
      "Sid": "S3LabObjectsAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::<S3_BUCKET_NAME>/*"
    },
    {
      "Sid": "RdsIamAuth",
      "Effect": "Allow",
      "Action": "rds-db:connect",
      "Resource": "arn:aws:rds-db:ap-south-1:<ACCOUNT_ID>:dbuser:<DBI_RESOURCE_ID>/tattvora_iam_user"
    },
    {
      "Sid": "S3DeploymentArtifactRead",
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::<DEPLOY_BUCKET>/tattvora-infrastructure-lab.zip"
    }
  ]
}
```
