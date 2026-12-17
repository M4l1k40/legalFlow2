<#
.SYNOPSIS
  Diagnostique (et répare) l'erreur « Could not obtain a Keycloak service account token ».
      .\scripts\diagnose.ps1          # teste chaque compte de service et dit exactement ce qui ne va pas
      .\scripts\diagnose.ps1 -Fix     # lance en plus keycloak-sync pour resynchroniser les secrets
      .\scripts\diagnose.ps1 -E2E     # rejoue tout le parcours réel : inscription, candidature, validation par l'admin plateforme
#>
param([switch]$Fix, [switch]$E2E)
$ErrorActionPreference = 'Continue'
$infra = Join-Path (Split-Path -Parent $PSScriptRoot) 'infrastructure'
Set-Location $infra

Write-Host "== Conteneurs ==" -ForegroundColor Cyan
docker compose ps --format "table {{.Name}}\t{{.Status}}"

function Test-Client($id, $secret) {
  try {
    $r = Invoke-RestMethod -Method Post -Uri 'http://localhost:8080/realms/legalflow/protocol/openid-connect/token' `
      -ContentType 'application/x-www-form-urlencoded' -Body @{ grant_type='client_credentials'; client_id=$id; client_secret=$secret }
    Write-Host ("  OK   {0} : jeton obtenu" -f $id) -ForegroundColor Green; return $true
  } catch {
    $detail = ''
    try { $detail = $_.ErrorDetails.Message } catch {}
    if (-not $detail) { $detail = $_.Exception.Message }
    Write-Host ("  ECHEC {0} : {1}" -f $id, $detail) -ForegroundColor Red; return $false
  }
}

Write-Host "`n== Accessibilité ==" -ForegroundColor Cyan
foreach ($u in 'http://localhost:9000/actuator/health','http://localhost:8080/realms/legalflow/.well-known/openid-configuration','http://localhost:5173/healthz','http://localhost:8025') {
  try { $null = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 $u; Write-Host "  OK    $u" -ForegroundColor Green }
  catch { Write-Host "  ECHEC $u  ->  $($_.Exception.Message)" -ForegroundColor Red }
}

Write-Host "`n== Comptes de service Keycloak ==" -ForegroundColor Cyan
$ok = $true
$ok = (Test-Client 'legalflow-platform-service' ($(if ($env:PLATFORM_SERVICE_CLIENT_SECRET) { $env:PLATFORM_SERVICE_CLIENT_SECRET } else { 'dev-only-platform-service-secret' }))) -and $ok
$ok = (Test-Client 'legalflow-user-service' ($(if ($env:KEYCLOAK_ADMIN_CLIENT_SECRET) { $env:KEYCLOAK_ADMIN_CLIENT_SECRET } else { 'dev-only-user-service-secret' }))) -and $ok

if (-not $ok -or $Fix) {
  Write-Host "`n== Resynchronisation (keycloak-sync) ==" -ForegroundColor Cyan
  docker compose up keycloak-sync 2>&1 | Select-String 'keycloak-sync'
  docker compose restart user-service platform-service notification-service | Out-Null
  Write-Host "Services redémarrés. Relancez ce script dans 30 secondes pour vérifier." -ForegroundColor Yellow
}

Write-Host "`n== Dernières erreurs Keycloak vues par les services ==" -ForegroundColor Cyan
docker compose logs --tail 200 platform-service user-service 2>&1 | Select-String 'Keycloak' | Select-Object -Last 6

if ($E2E) {
  Write-Host "`n== Test de bout en bout (inscription, candidature de cabinet, validation, demande de service) ==" -ForegroundColor Cyan
  python -m pip install --quiet requests
  python (Join-Path (Split-Path -Parent $PSScriptRoot) 'infrastructure\scripts\e2e-platform.py')
}
