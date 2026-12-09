# Phase 2 — Minikube et namespaces

État vérifié le 6 décembre 2026. Le cluster est local et monoposte : `legalflow-staging` et `legalflow-production` partagent le même nœud, le même cluster et ses ressources. Cette séparation de namespaces ne remplace pas deux clusters indépendants.

## Versions et configuration

| Composant | Version / configuration |
|---|---|
| Docker Desktop Engine | 29.8.2 |
| Docker visible dans WSL | 12 546 486 272 octets, 4 CPU |
| Minikube | v1.39.0 |
| Kubernetes | v1.36.1 |
| Runtime Kubernetes | containerd 2.3.4 |
| kubectl client | v1.36.1 |
| Helm local | Non installé |
| Argo CD étudié pour la suite | v3.6.4, qui embarque Helm 4.3.2 |
| Mémoire/CPU alloués au conteneur Minikube | 10 GiB / 4 CPU |
| Add-ons Minikube | Aucun activé |

Minikube v1.39.0 prend en charge Kubernetes v1.36. Argo CD v3.6 est testé avec Kubernetes v1.36. Le runtime `containerd` a été sélectionné explicitement pour rendre la configuration reproductible.

Somme SHA-256 vérifiée du binaire officiel Windows amd64 Minikube :

```text
776386465ded2cf610ae397fe302de32c44d12134b5ce7ce98ab05bd7713b360
```

Le disque de données Docker est sur `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` (35,7 Go au relevé). `MINIKUBE_HOME` est défini à `D:\tools\minikube-home`.

## Commandes de création et de vérification

Démarrage exécuté dans PowerShell :

```powershell
$env:MINIKUBE_HOME='D:\tools\minikube-home'
Write-Output $env:MINIKUBE_HOME
& 'D:\tools\bin\minikube.exe' start --driver=docker --kubernetes-version=v1.36.1 --container-runtime=containerd --memory=10240mb --cpus=4
```

Vérifications exécutées :

```powershell
& 'D:\tools\bin\minikube.exe' status
kubectl get nodes -o wide
kubectl get pods -A -o wide
kubectl config current-context
docker inspect minikube --format 'MemoryBytes={{.HostConfig.Memory}} NanoCPUs={{.HostConfig.NanoCpus}}'
```

Résultat final : le contexte courant est `minikube`; le nœud `minikube` est `Ready`, en Kubernetes `v1.36.1`, avec `containerd://2.3.4`. Les huit pods de `kube-system` étaient tous `Running` et prêts (CoreDNS, etcd, kindnet, API server, controller manager, kube-proxy, scheduler et storage provisioner).

Seuls les deux namespaces d’application demandés ont été créés :

```powershell
kubectl create namespace legalflow-staging
kubectl create namespace legalflow-production
kubectl get namespaces legalflow-staging legalflow-production
```

Les deux namespaces sont `Active`. Une première commande de vérification JSONPath a échoué à cause de l’échappement des retours à la ligne dans PowerShell; les créations ont réussi, et l’état a ensuite été vérifié avec `kubectl get namespaces`.

## État Docker et espace disque

Au dernier relevé, `docker ps` ne montrait que le conteneur Minikube (`Up`). Les conteneurs LegalFlow et Secureflow préexistants étaient toujours `Exited`; aucun de ces conteneurs ou volumes n’a été supprimé ou modifié.

| Emplacement | Espace libre / taille au relevé |
|---|---:|
| C: libre | 42,7 Go |
| D: libre | 122,77 Go |
| `D:\tools\minikube-home` | 0,83 Go (31 fichiers) |
| VHDX de données Docker | 35,7 Go |

## Incident de diagnostic Docker

Avant le déplacement du disque Docker, `docker system df` échouait en lisant l’usage du cache de build :

```text
Error response from daemon: error getting build cache usage: error getting build cache usage: failed to get usage for n5jq9qabwokx6dy7ofy478a0v: lstat /var/lib/desktop-containerd/daemon/io.containerd.snapshotter.v1.overlayfs/snapshots/3185/fs: no such file or directory
```

Aucun `prune`, nettoyage ou autre action destructive n’a été exécuté. Les conteneurs et volumes Compose existants ont été conservés.
