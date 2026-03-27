param(
    [string]$RegistryHost = "crpi-txmb5n748iumrp6b.cn-beijing.personal.cr.aliyuncs.com",
    [string]$Namespace = "iot_pt",
    [string]$BackendRepository = "iot-backend",
    [string]$FrontendRepository = "iot-frontend",
    [string]$Version = "",
    [switch]$NoCache
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

if ([string]::IsNullOrWhiteSpace($Version)) {
    try {
        $Version = (git rev-parse --short HEAD).Trim()
    } catch {
        $Version = "latest"
    }
}

$BackendLocal = "iot-backend:$Version"
$FrontendLocal = "iot-frontend:$Version"
$BackendRemote = "$RegistryHost/$Namespace/$BackendRepository:$Version"
$FrontendRemote = "$RegistryHost/$Namespace/$FrontendRepository:$Version"
$BackendLatestRemote = "$RegistryHost/$Namespace/$BackendRepository:latest"
$FrontendLatestRemote = "$RegistryHost/$Namespace/$FrontendRepository:latest"

$BuildArgs = @()
if ($NoCache) {
    $BuildArgs += "--no-cache"
}

Write-Host "[1/6] Building backend image: $BackendLocal" -ForegroundColor Cyan
docker build @BuildArgs -f backend/Dockerfile -t $BackendLocal backend

Write-Host "[2/6] Building frontend image: $FrontendLocal" -ForegroundColor Cyan
docker build @BuildArgs -f frontend/Dockerfile -t $FrontendLocal frontend

Write-Host "[3/6] Tagging backend image" -ForegroundColor Cyan
docker tag $BackendLocal $BackendRemote
docker tag $BackendLocal $BackendLatestRemote

Write-Host "[4/6] Tagging frontend image" -ForegroundColor Cyan
docker tag $FrontendLocal $FrontendRemote
docker tag $FrontendLocal $FrontendLatestRemote

Write-Host "[5/6] Pushing backend image" -ForegroundColor Cyan
docker push $BackendRemote
docker push $BackendLatestRemote

Write-Host "[6/6] Pushing frontend image" -ForegroundColor Cyan
docker push $FrontendRemote
docker push $FrontendLatestRemote

Write-Host "Done." -ForegroundColor Green
Write-Host "Backend:  $BackendRemote"
Write-Host "Frontend: $FrontendRemote"
