# Creates the sealed database passwords of the additional staging services.
# Run from the repository root, with the staging cluster started.
$ErrorActionPreference = "Stop"
$out = "deploy/sealed-secrets/legalflow-staging/legalflow-app-db-credentials.yaml"
if (Test-Path $out) { throw "$out already exists: nothing changed." }

$kubeseal = (Get-Command kubeseal -ErrorAction SilentlyContinue).Source
if (-not $kubeseal) {
    $kubeseal = (Get-ChildItem D:\tools -Recurse -Filter kubeseal.exe -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
}
if (-not $kubeseal) { throw "kubeseal.exe not found." }

$controller = kubectl get deploy -A -o jsonpath='{range .items[*]}{.metadata.namespace}/{.metadata.name}{\"\n\"}{end}' |
    Where-Object { $_ -match "sealed-secrets" } | Select-Object -First 1
if (-not $controller) { throw "Sealed Secrets controller not found." }
$ns, $name = $controller.Split("/")

$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$kubectlArgs = @("create", "secret", "generic", "legalflow-app-db-credentials",
    "-n", "legalflow-staging", "--dry-run=client", "-o", "json")
foreach ($s in "appointment", "judicial", "deadline", "billing", "consultation") {
    $bytes = New-Object byte[] 24
    $rng.GetBytes($bytes)
    $password = -join ($bytes | ForEach-Object { $_.ToString("x2") })
    $key = $s.ToUpper()
    $kubectlArgs += "--from-literal=${key}_DB_USER=${s}_user"
    $kubectlArgs += "--from-literal=${key}_DB_PASSWORD=$password"
}

$tmp = [IO.Path]::GetTempFileName()
try {
    & kubectl @kubectlArgs | Out-File -Encoding ascii $tmp
    & $kubeseal --controller-namespace $ns --controller-name $name --format yaml -f $tmp -w $out
    if ($LASTEXITCODE -ne 0) { throw "kubeseal failed." }
    "Created $out"
} finally {
    Remove-Item $tmp -Force
}
