# LegalFlow sur Kubernetes, sur votre PC (kind)

Démo complète : les 12 services, Keycloak, RabbitMQ, 10 bases PostgreSQL, Prometheus/Grafana, Mailpit, derrière un contrôleur Ingress.

## Prérequis
- Docker Desktop avec **au moins 8 Go de mémoire** (Settings > Resources). 10 à 12 Go est plus confortable.
- `winget install Kubernetes.kind` et `winget install Kubernetes.kubectl` (kubectl 1.29 ou plus récent).
- Les ports 80 et 443 de votre PC libres (arrêtez IIS/WSL-nginx s'ils les utilisent).
- Internet : les adresses `*.localtest.me` pointent vers `127.0.0.1` via le DNS public.

## Utilisation
```powershell
.\scripts\k8s-local.ps1 up       # 20 à 40 minutes la première fois
.\scripts\k8s-local.ps1 status
.\scripts\k8s-local.ps1 down     # supprime le cluster ET les données
```
Si Windows bloque le script : `pwsh -ExecutionPolicy Bypass -File .\scripts\k8s-local.ps1 up`

| Quoi | Adresse |
|---|---|
| Application | http://app.localtest.me |
| API | http://api.localtest.me |
| Keycloak | http://auth.localtest.me (admin / admin) |
| E-mails de test | http://mail.localtest.me |

Comptes : `platform-admin` / `platform-admin` (valide les cabinets), `admin`, `lawyer-a`, `secretary-a` (mot de passe = identifiant).

## Ce que fait le script
1. crée un cluster kind (ports 80/443 redirigés) ; 2. installe ingress-nginx ;
3. configure CoreDNS pour que `*.localtest.me` mène au contrôleur Ingress *à l'intérieur* du cluster
(sinon les services ne peuvent pas vérifier les jetons Keycloak : dans un pod, `localtest.me` serait `127.0.0.1`) ;
4. construit les images et **reconstruit le front** avec les adresses du cluster (elles sont figées dans le bundle) ;
5. charge les images dans kind ; 6. crée les secrets (une seule fois) ; 7. applique `kubernetes/overlays/local`.

## Différences avec la production (`kubernetes/base`)
HTTP sans TLS, images locales, pas d'autoscaling, ressources réduites, realm de démonstration, Mailpit à la place d'un vrai SMTP.
Les `NetworkPolicy` sont déclarées mais **kind ne les applique pas** (CNI par défaut).

## Dépannage
- `kubectl -n legalflow get pods` : un pod `Pending` signifie en général trop peu de mémoire dans Docker Desktop.
- `kubectl -n legalflow logs deploy/platform-service --tail 80`
- Les adresses ne s'ouvrent pas : ajoutez dans `C:\Windows\System32\drivers\etc\hosts` la ligne
  `127.0.0.1 app.localtest.me api.localtest.me auth.localtest.me mail.localtest.me`
- Repartir de zéro : `.\scripts\k8s-local.ps1 down` puis `up`.
