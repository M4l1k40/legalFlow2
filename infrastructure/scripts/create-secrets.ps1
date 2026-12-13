[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('legalflow-staging', 'legalflow-production')]
    [string]$Namespace,

    [switch]$Seal
)

$ErrorActionPreference = 'Stop'

function New-RandomSecret {
    $bytes = New-Object byte[] 32
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $generator.GetBytes($bytes)
        return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
    } finally {
        $generator.Dispose()
    }
}

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$secretDirectory = Join-Path $repositoryRoot '.secrets'
$secretFile = Join-Path $secretDirectory "phase3-$Namespace.json"
$realmTemplateFile = Join-Path $PSScriptRoot '..\keycloak\legalflow-realm-template.json'
$sealedDirectory = Join-Path $repositoryRoot "deploy\sealed-secrets\$Namespace"

$kubectl = Get-Command kubectl -ErrorAction SilentlyContinue
if (-not $kubectl) {
    throw 'kubectl is required on PATH to create the Phase 3 Kubernetes Secrets.'
}

if ($Seal -and -not (Get-Command kubeseal -ErrorAction SilentlyContinue)) {
    throw 'kubeseal is required on PATH when -Seal is used.'
}

$currentContext = (& kubectl config current-context).Trim()
if ($LASTEXITCODE -ne 0) {
    throw 'Unable to read the current kubectl context.'
}
if ($currentContext -ne 'minikube') {
    throw "Refusing to create Secrets outside the minikube context (current: $currentContext)."
}

$namespaceJson = & kubectl get namespace $Namespace -o json
if ($LASTEXITCODE -ne 0) {
    throw "Unable to read namespace $Namespace."
}
$namespaceStatus = ($namespaceJson | ConvertFrom-Json).status.phase
if ($namespaceStatus -ne 'Active') {
    throw "Namespace $Namespace is not Active."
}

if (-not (Test-Path -LiteralPath $secretDirectory -PathType Container)) {
    New-Item -ItemType Directory -Path $secretDirectory | Out-Null
}

$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $secretDirectory '/inheritance:r' '/grant:r' "$($identity):(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw 'Unable to restrict access to the local .secrets directory.'
}

if (Test-Path -LiteralPath $secretFile -PathType Leaf) {
    $savedSecrets = Get-Content -LiteralPath $secretFile -Raw | ConvertFrom-Json
} else {
    $savedSecrets = [pscustomobject]@{
        postgres = [pscustomobject]@{
            POSTGRES_USER = 'legalflow_admin'
            POSTGRES_PASSWORD = New-RandomSecret
            CLIENT_DB_USER = 'client_user'
            CLIENT_DB_PASSWORD = New-RandomSecret
            CASE_DB_USER = 'case_user'
            CASE_DB_PASSWORD = New-RandomSecret
            KEYCLOAK_DB_USER = 'keycloak_user'
            KEYCLOAK_DB_PASSWORD = New-RandomSecret
        }
        rabbitmq = [pscustomobject]@{
            RABBITMQ_DEFAULT_USER = 'legalflow'
            RABBITMQ_DEFAULT_PASS = New-RandomSecret
        }
        keycloakAdmin = [pscustomobject]@{
            username = 'legalflow-admin'
            password = New-RandomSecret
        }
        userServiceClient = [pscustomobject]@{
            clientSecret = New-RandomSecret
        }
    }
    $secretJson = ConvertTo-Json -InputObject $savedSecrets -Depth 8
    [System.IO.File]::WriteAllText(
        $secretFile,
        $secretJson,
        (New-Object System.Text.UTF8Encoding($false))
    )
    & icacls.exe $secretFile '/inheritance:r' '/grant:r' "$($identity):F" | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw 'Unable to restrict access to the local secrets file.'
    }
}

$realm = Get-Content -LiteralPath $realmTemplateFile -Raw | ConvertFrom-Json
$realm.realm = $Namespace
$serviceClient = $realm.clients | Where-Object { $_.clientId -eq 'legalflow-user-service' } | Select-Object -First 1
if (-not $serviceClient) {
    throw 'The realm template is missing the legalflow-user-service client.'
}
$serviceClient | Add-Member -NotePropertyName secret -NotePropertyValue $savedSecrets.userServiceClient.clientSecret -Force
$realmImport = ConvertTo-Json -InputObject $realm -Depth 20

$secretData = @(
    @{
        Name = 'legalflow-postgres-credentials'
        Data = $savedSecrets.postgres
    },
    @{
        Name = 'legalflow-rabbitmq-credentials'
        Data = $savedSecrets.rabbitmq
    },
    @{
        Name = 'legalflow-keycloak-admin'
        Data = $savedSecrets.keycloakAdmin
    },
    @{
        Name = 'legalflow-user-service-client'
        Data = @{ 'client-secret' = $savedSecrets.userServiceClient.clientSecret }
    },
    @{
        Name = 'legalflow-realm-import'
        Data = @{ 'legalflow-realm.json' = $realmImport }
    }
)

foreach ($secret in $secretData) {
    $encodedData = [ordered]@{}
    if ($secret.Data -is [System.Collections.IDictionary]) {
        foreach ($key in $secret.Data.Keys) {
            $encodedData[$key] = [Convert]::ToBase64String(
                [System.Text.Encoding]::UTF8.GetBytes([string]$secret.Data[$key])
            )
        }
    } else {
        foreach ($entry in $secret.Data.PSObject.Properties) {
            $encodedData[$entry.Name] = [Convert]::ToBase64String(
                [System.Text.Encoding]::UTF8.GetBytes([string]$entry.Value)
            )
        }
    }

    $manifest = [ordered]@{
        apiVersion = 'v1'
        kind = 'Secret'
        metadata = @{
            name = $secret.Name
            namespace = $Namespace
        }
        type = 'Opaque'
        data = $encodedData
    }
    $manifestPath = Join-Path $secretDirectory ('.apply-' + [guid]::NewGuid().ToString('N') + '.json')
    try {
        $manifestJson = ConvertTo-Json -InputObject $manifest -Depth 10
        [System.IO.File]::WriteAllText(
            $manifestPath,
            $manifestJson,
            (New-Object System.Text.UTF8Encoding($false))
        )
        if ($Seal) {
            $sealedYaml = Get-Content -LiteralPath $manifestPath -Raw | & kubeseal --format yaml
            if ($LASTEXITCODE -ne 0) {
                throw "kubeseal failed while sealing Secret $($secret.Name)."
            }
            if (-not (Test-Path -LiteralPath $sealedDirectory -PathType Container)) {
                New-Item -ItemType Directory -Path $sealedDirectory | Out-Null
            }
            $sealedPath = Join-Path $sealedDirectory ($secret.Name + '.yaml')
            [System.IO.File]::WriteAllText(
                $sealedPath,
                (($sealedYaml -join "`n") + "`n"),
                (New-Object System.Text.UTF8Encoding($false))
            )
            Write-Output "Sealed Secret $($secret.Name) written to $sealedPath."
        } else {
            & kubectl apply -f $manifestPath | Out-Null
            if ($LASTEXITCODE -ne 0) {
                throw "kubectl failed while applying Secret $($secret.Name)."
            }
            Write-Output "Applied Secret $($secret.Name) in namespace $Namespace."
        }
    } finally {
        if (Test-Path -LiteralPath $manifestPath) {
            Remove-Item -LiteralPath $manifestPath -Force
        }
    }
}

Write-Output "Random secrets are stored in the Git-ignored file .secrets/phase3-$Namespace.json; values were not displayed."
