<#
.SYNOPSIS
  Génère .env.prod (production Docker Compose) avec des secrets aléatoires. Lancez-le depuis n'importe où :
      .\scripts\make-env-prod.ps1            # crée .env.prod à la racine du dépôt
      .\scripts\make-env-prod.ps1 -Force     # écrase un .env.prod existant
  Ensuite : éditez les adresses publiques et le SMTP dans .env.prod, puis
      cd infrastructure
      docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file ../.env.prod up -d --build
#>
param([switch]$Force)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$example = Join-Path $root '.env.prod.example'
$target = Join-Path $root '.env.prod'
if ((Test-Path $target) -and -not $Force) { throw ".env.prod existe déjà ($target). Utilisez -Force pour l'écraser." }

function New-Secret {
  $bytes = New-Object byte[] 24
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  ([BitConverter]::ToString($bytes) -replace '-', '').ToLower()   # hexadécimal : sans caractère spécial
}

$lines = Get-Content $example | ForEach-Object {
  if ($_ -match '^(KEYCLOAK_ADMIN_USER)=$') { "$($Matches[1])=kcadmin" }
  elseif ($_ -match '^(MAIL_USERNAME|MAIL_PASSWORD)=$') { $_ }                      # SMTP : à renseigner à la main
  elseif ($_ -match '^([A-Z0-9_]+)=$') { "$($Matches[1])=$(New-Secret)" }
  else { $_ }
}
Set-Content -Path $target -Value $lines -Encoding UTF8
Write-Host "OK : $target créé avec des secrets aléatoires." -ForegroundColor Green
Write-Host "À faire : adresses publiques (KEYCLOAK_PUBLIC_URL, LEGALFLOW_*, VITE_*) et SMTP (MAIL_*)." -ForegroundColor Yellow
