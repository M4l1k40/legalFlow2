<#
.SYNOPSIS
  Démo LegalFlow sur Kubernetes, sur votre PC, avec kind (Kubernetes dans Docker).

    .\scripts\k8s-local.ps1 up       # crée le cluster, construit les images, déploie (première fois : 20 à 40 min)
    .\scripts\k8s-local.ps1 status   # état des pods et adresses
    .\scripts\k8s-local.ps1 down     # supprime le cluster et toutes ses données

  Prérequis : Docker Desktop (au moins 8 Go de mémoire alloués), kind et kubectl.
      winget install Kubernetes.kind ; winget install Kubernetes.kubectl
  Si le script est bloqué par Windows :  pwsh -ExecutionPolicy Bypass -File .\scripts\k8s-local.ps1 up
#>
param([ValidateSet('up', 'down', 'status')][string]$Action = 'up')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$infra = Join-Path $root 'infrastructure'
$overlay = Join-Path $infra 'kubernetes\overlays\local'
$cluster = 'legalflow'
$ns = 'legalflow'
$ingressUrl = 'https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.12.1/deploy/static/provider/kind/deploy.yaml'
$backends = 'gateway', 'client-service', 'case-service', 'appointment-service', 'judicial-service', 'document-service',
            'deadline-service', 'notification-service', 'billing-service', 'consultation-service', 'user-service', 'platform-service'

function Step($text) { Write-Host "`n>> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "ERREUR : $text" -ForegroundColor Red; exit 1 }
function Need($cmd, $hint) { if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Fail "'$cmd' est introuvable. $hint" } }
function Run($label) { if ($LASTEXITCODE -ne 0) { Fail "$label a échoué (code $LASTEXITCODE)." } }

function Show-Urls {
  Write-Host @"

  Application ......... http://app.localhost
  API (gateway) ....... http://api.localhost
  Keycloak (admin) .... http://auth.localhost      admin / admin
  E-mails de test ..... http://mail.localhost      (Mailpit)

  Comptes de démonstration (mot de passe = identifiant) :
    platform-admin   valide les cabinets      admin   administrateur du cabinet de démonstration
    lawyer-a, secretary-a ...

  Supprimer tout :  .\scripts\k8s-local.ps1 down
"@ -ForegroundColor Green
}

Need docker 'Installez Docker Desktop.'
Need kubectl 'winget install Kubernetes.kubectl'

if ($Action -eq 'down') {
  Need kind 'winget install Kubernetes.kind'
  kind delete cluster --name $cluster
  exit 0
}
if ($Action -eq 'status') {
  kubectl --context "kind-$cluster" -n $ns get pods
  Show-Urls
  exit 0
}

# ------------------------------------------------------------------------------------------------- up
Need kind 'winget install Kubernetes.kind'
docker info *> $null
if ($LASTEXITCODE -ne 0) { Fail "Docker ne répond pas. Démarrez Docker Desktop." }
$memGb = [math]::Round([double](docker info --format '{{.MemTotal}}') / 1GB, 1)
if ($memGb -lt 8) {
  Write-Host "ATTENTION : Docker n'a que $memGb Go de mémoire. Il en faut au moins 8 (Docker Desktop > Settings > Resources)." -ForegroundColor Yellow
}

Step "1/7 Cluster kind '$cluster'"
$existing = kind get clusters 2>$null
if ($existing -notcontains $cluster) {
  kind create cluster --config (Join-Path $overlay 'kind-config.yaml'); Run 'kind create cluster'
} else { Write-Host "Le cluster existe déjà." }
kubectl config use-context "kind-$cluster" | Out-Null

Step "2/7 Contrôleur Ingress (ingress-nginx)"
kubectl get namespace ingress-nginx *> $null
if ($LASTEXITCODE -ne 0) { kubectl apply -f $ingressUrl; Run 'installation ingress-nginx' }
kubectl -n ingress-nginx wait --for=condition=ready pod -l app.kubernetes.io/component=controller --timeout=300s; Run 'attente ingress-nginx'

Step "3/7 DNS du cluster : *.localhost doit mener au contrôleur Ingress (pas à 127.0.0.1 du pod)"
$corefile = (kubectl -n kube-system get configmap coredns -o 'jsonpath={.data.Corefile}') -join "`n"
if ($corefile -notmatch 'app\.localhost') {
  $target = 'ingress-nginx-controller.ingress-nginx.svc.cluster.local'
  $rules = ($('app', 'api', 'auth', 'mail') | ForEach-Object { "    rewrite name $_.localhost $target" }) -join "`n"
  $patched = [regex]::Replace($corefile, '(?m)^[ \t]*ready[ \t]*$', "`$0`n$rules", 1)
  if ($patched -eq $corefile) { Fail "Corefile CoreDNS inattendu : ajoutez à la main les lignes 'rewrite name ... $target'." }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) 'Corefile'
  [IO.File]::WriteAllText($tmp, $patched + "`n", (New-Object Text.UTF8Encoding $false))
  kubectl -n kube-system create configmap coredns --from-file=Corefile=$tmp --dry-run=client -o yaml | kubectl apply -f -; Run 'mise à jour CoreDNS'
  kubectl -n kube-system rollout restart deployment coredns | Out-Null
  kubectl -n kube-system rollout status deployment coredns --timeout=120s | Out-Null
} else { Write-Host "Déjà configuré." }

Step "4/7 Construction des images (cache Docker : rapide si vous avez déjà lancé la pile Docker Compose)"
Push-Location $infra
try {
  docker compose -p infrastructure -f docker-compose.yml build @backends; Run 'docker compose build'
} finally { Pop-Location }
foreach ($svc in $backends) {
  $src = "infrastructure-$svc"
  docker image inspect $src *> $null
  if ($LASTEXITCODE -ne 0) { Fail "Image '$src' introuvable après la construction." }
  docker tag $src "legalflow-local/${svc}:local"
}
# Les adresses du front sont figées dans le bundle : on le reconstruit avec les adresses du cluster.
docker build -t legalflow-local/frontend:local --build-arg VITE_API_URL=http://api.localhost `
  --build-arg VITE_KEYCLOAK_URL=http://auth.localhost (Join-Path $root 'frontend'); Run 'build du frontend'

Step "5/7 Chargement des images dans kind"
foreach ($svc in ($backends + 'frontend')) {
  Write-Host "  $svc"
  kind load docker-image "legalflow-local/${svc}:local" --name $cluster; Run "chargement de $svc"
}

Step "6/7 Secrets (valeurs de démonstration, créés une seule fois)"
kubectl apply -f (Join-Path $infra 'kubernetes\base\namespace.yaml') | Out-Null
kubectl -n $ns get secret legalflow-secrets *> $null
if ($LASTEXITCODE -ne 0) {
  # Doivent être identiques à ceux du realm de démonstration (infrastructure/keycloak/legalflow-realm.json).
  $fixed = @{
    'user-service-client-secret' = 'dev-only-user-service-secret'
    'platform-service-client-secret' = 'dev-only-platform-service-secret'
    'notification-service-client-secret' = 'dev-only-notification-service-secret'
    'kc-secret-legalflow-gateway' = 'legalflow-gateway-secret'
    'keycloak-admin-user' = 'admin'; 'keycloak-admin-password' = 'admin'
    'grafana-admin-user' = 'admin'; 'grafana-admin-password' = 'admin'
    'mail-username' = 'dev'; 'mail-password' = 'dev'; 'whatsapp-access-token' = 'unused'
  }
  $keys = Select-String -Path (Join-Path $infra 'kubernetes\secrets.example.yaml') -Pattern '^\s{2}([a-z0-9-]+):\s*REPLACE_ME' |
    ForEach-Object { $_.Matches[0].Groups[1].Value }
  $literals = foreach ($k in $keys) {
    if ($fixed.ContainsKey($k)) { $v = $fixed[$k] }
    else { $b = New-Object byte[] 18; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $v = ([BitConverter]::ToString($b) -replace '-', '').ToLower() }
    "--from-literal=$k=$v"
  }
  kubectl -n $ns create secret generic legalflow-secrets @literals; Run 'création des secrets'
} else { Write-Host "Déjà créés." }

Step "7/7 Déploiement"
kubectl apply -k $overlay; Run 'kubectl apply -k'
Write-Host "Attente des services (Keycloak et les 12 services Java mettent 3 à 8 minutes à démarrer)..."
foreach ($d in 'keycloak', 'platform-service', 'user-service', 'gateway', 'frontend') {
  kubectl -n $ns rollout status "deployment/$d" --timeout=900s; Run "démarrage de $d"
}
kubectl -n $ns get pods
Write-Host "`nLegalFlow tourne sur Kubernetes." -ForegroundColor Green
Show-Urls
