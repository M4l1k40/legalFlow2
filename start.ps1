<#
.SYNOPSIS
  Démarre TOUTE la plateforme LegalFlow (Docker Compose) et attend qu'elle soit prête.
.EXAMPLE
  .\start.ps1            # démarrage (construit les images au besoin)
  .\start.ps1 -Reset     # repart de zéro (efface bases, realm Keycloak et fichiers)
#>
param([switch]$Reset)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot 'infrastructure')

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Docker Desktop est requis : https://docs.docker.com/desktop/" }

if ($Reset) {
  Write-Host '>> Remise à zéro (volumes supprimés)...'
  docker compose down --volumes --remove-orphans
}

Write-Host '>> Construction et démarrage des conteneurs (la première fois : 10 à 20 minutes)...'
docker compose up -d --build
if ($LASTEXITCODE -ne 0) { throw 'docker compose up a échoué. Voir : docker compose logs' }

Write-Host '>> Attente des services...'
$urls = @(
  'http://localhost:8080/realms/legalflow/.well-known/openid-configuration',
  'http://localhost:9000/actuator/health',
  'http://localhost:8091/actuator/health',
  'http://localhost:5173/healthz'
)
$deadline = (Get-Date).AddMinutes(25)
while ($true) {
  $ready = $true
  foreach ($url in $urls) {
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5 | Out-Null } catch { $ready = $false }
  }
  if ($ready) { break }
  if ((Get-Date) -gt $deadline) { throw 'Délai dépassé. Voir : docker compose ps  /  docker compose logs <service>' }
  Start-Sleep -Seconds 5
  Write-Host -NoNewline '.'
}
Write-Host ''

Write-Host '>> Création des comptes de démonstration (client-a, secrétaire, avocats)...'
try { & (Join-Path $PSScriptRoot 'infrastructure\scripts\seed-keycloak-users.ps1') | Out-Null }
catch { Write-Warning 'Comptes de démonstration : voir le README (section « Données de démonstration »).' }

@'

  LegalFlow est prêt.

  Application ............ http://localhost:5173
  API (gateway) .......... http://localhost:9000
  Keycloak (admin) ....... http://localhost:8080    admin / admin
  E-mails de test ........ http://localhost:8025    (Mailpit : tous les e-mails envoyés par la plateforme)
  Grafana ................ http://localhost:3000    admin / admin
  Prometheus ............. http://localhost:9090

  Comptes de démonstration (mot de passe = identifiant) :
    platform-admin   administrateur de la plateforme (valide les cabinets)
    admin            administrateur d'un cabinet de démonstration
    lawyer-a         avocat       secretary-a   secrétaire

  Arrêter : cd infrastructure ; docker compose down      Tout effacer : .\start.ps1 -Reset
'@ | Write-Host
