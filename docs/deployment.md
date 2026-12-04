# Deployment Guide (Amazon Linux 2023)

## 1. Build the Deployment ZIP
On Windows:
```powershell
.\deployment\scripts\build-zip.ps1
```
On Linux/macOS:
```bash
./deployment/scripts/build-zip.sh
```
This produces `tattvora-infrastructure-lab.zip` containing `backend/`, `frontend/dist/`, `database/`, `deployment/`, and `.env.example`.

## 2. Upload to Private S3 Deployment Bucket
```bash
aws s3 cp tattvora-infrastructure-lab.zip s3://<DEPLOY_BUCKET>/tattvora-infrastructure-lab.zip --region ap-south-1
```

## 3. Automated EC2 `user_data` Bootstrap
Configure Terraform `user_data` using `deployment/scripts/user-data.sh`. It downloads the ZIP from S3 using the EC2 IAM instance role, extracts to `/opt/tattvora-infrastructure-lab`, installs production dependencies via NAT Gateway, and enables `tattvora-lab.service`.

## 4. Manual Deployment via AWS Systems Manager Session Manager
No inbound SSH or public IP is required:
```bash
aws ssm start-session --target <INSTANCE_ID> --region ap-south-1
```
Inside the session:
```bash
sudo mkdir -p /etc/tattvora-lab
sudo cp /opt/tattvora-infrastructure-lab/.env.example /etc/tattvora-lab/tattvora-lab.env
sudo vi /etc/tattvora-lab/tattvora-lab.env
sudo bash /opt/tattvora-infrastructure-lab/deployment/scripts/install-al2023.sh
```

## 5. Graceful Restart & Logs
```bash
sudo systemctl restart tattvora-lab.service
sudo journalctl -u tattvora-lab.service -f
```
