$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path "$PSScriptRoot\..\.."
$OutZip = Join-Path $RootDir "tattvora-infrastructure-lab.zip"

Write-Host "Building frontend production bundle..." -ForegroundColor Cyan
Push-Location (Join-Path $RootDir "frontend")
npm install
npm run build
Pop-Location

if (Test-Path $OutZip) { Remove-Item $OutZip -Force }

$Staging = Join-Path $env:TEMP "tattvora-lab-stage"
if (Test-Path $Staging) { Remove-Item $Staging -Recurse -Force }
New-Item -ItemType Directory -Path $Staging | Out-Null

Copy-Item (Join-Path $RootDir "backend") $Staging -Recurse -Exclude "node_modules"
New-Item -ItemType Directory -Path (Join-Path $Staging "frontend") | Out-Null
Copy-Item (Join-Path $RootDir "frontend\dist") (Join-Path $Staging "frontend\dist") -Recurse
Copy-Item (Join-Path $RootDir "database") $Staging -Recurse
Copy-Item (Join-Path $RootDir "deployment") $Staging -Recurse
Copy-Item (Join-Path $RootDir ".env.example") $Staging

Compress-Archive -Path "$Staging\*" -DestinationPath $OutZip
Remove-Item $Staging -Recurse -Force

Write-Host "Created deployment artifact: $OutZip" -ForegroundColor Green
