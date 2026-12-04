# S3 Setup

1. Create a private S3 bucket with **Block All Public Access** enabled and **SSE-S3 (AES256)** or **SSE-KMS** default encryption.
2. Configure CORS on the bucket to allow `PUT` from the ALB origin for browser-direct presigned uploads.
3. Set `S3_BUCKET_NAME` and `AWS_REGION=ap-south-1` in `/etc/tattvora-lab/tattvora-lab.env`.
