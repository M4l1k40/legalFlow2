# Déploiement de LegalFlow

Le guide de démarrage rapide est dans le [README](../README.md#2-démarrage-en-3-minutes). Ce document couvre les environnements réels.

## 1. Développement / démonstration (Docker Compose)

```bash
./start.sh            # ou .\start.ps1 sous Windows
```

Tout est dans `infrastructure/docker-compose.yml` (28 conteneurs) : Keycloak (realm importé automatiquement), 10 bases PostgreSQL + celle de Keycloak (dev-file), RabbitMQ, Mailpit, 12 services, frontend nginx, Prometheus, Grafana.

Les documents sont stockés sur le volume `legalflow_document_files` (`DOCUMENT_STORAGE_DIR`), à sauvegarder avec les bases.

## 2. Un serveur de production (Docker Compose)

```bash
cp .env.prod.example .env.prod          # remplacez TOUTES les valeurs
cd infrastructure
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file ../.env.prod up -d --build
```

`docker-compose.prod.yml` est **généré** (`python3 infrastructure/scripts/generate-prod-compose.py`, Compose >= 2.24) :

* ne publie que **gateway (9000), Keycloak (8080) et frontend (5173)** → placez-les derrière un reverse proxy TLS (Caddy, nginx, Traefik) qui ajoute aussi la limitation de débit ;
* **refuse de démarrer** tant qu’un secret manque (`${VAR:?}`) ;
* Keycloak en mode production : base PostgreSQL dédiée, hostname public, realm de production (`keycloak/prod/legalflow-realm.json` : aucun compte de démonstration, connexion directe par mot de passe désactivée, secrets, SMTP, URL du frontend lus dans l’environnement).

Variables : voir `.env.prod.example` (les 27 variables obligatoires sont listées). Adresses publiques à fixer : `KEYCLOAK_PUBLIC_URL`, `LEGALFLOW_FRONTEND_URL`, `LEGALFLOW_API_URL`, `VITE_API_URL`, `VITE_KEYCLOAK_URL`. Le gateway doit aussi autoriser l’origine du frontend (`CORS_ALLOWED_ORIGINS` est dérivé de `LEGALFLOW_FRONTEND_URL`).

**Premier administrateur de la plateforme** : console Keycloak → realm `legalflow` → créer un utilisateur, définir un mot de passe, lui donner le rôle `PLATFORM_ADMIN`. Il valide ensuite les cabinets depuis `/platform`.

## 3. Kubernetes (kustomize)

Prérequis : cluster, Ingress NGINX, cert-manager (`ClusterIssuer letsencrypt-prod`), registre d’images (GHCR par défaut).

```bash
cd infrastructure/kubernetes
cp secrets.example.yaml secrets.yaml      # remplacez chaque REPLACE_ME (openssl rand -base64 32) ; NE PAS COMMITER
kubectl apply -f base/namespace.yaml
kubectl apply -f secrets.yaml
kubectl apply -k base
```

À adapter : domaines (`*.legalflow.example.com`) et `KEYCLOAK_ISSUER_URI` dans `generate.py` (les fichiers de `base/` sont générés : `python3 infrastructure/kubernetes/generate.py`, ou `make generate`), tags d’images (le workflow CD publie `vX.Y.Z` et `sha-xxxxxxx`).

Contenu : 10 PostgreSQL + Keycloak (+ sa base), RabbitMQ, 12 services, frontend, Prometheus, Grafana, **Ingress TLS avec limitation de débit** (20 req/s/IP), NetworkPolicies (seuls frontend / gateway / Keycloak sont joignables depuis l’Ingress), HPA, PDB, **sauvegardes quotidiennes**.

Secrets gérés (Vault, AWS, GCP, Azure) : `kubectl apply -k overlays/external-secrets` (External Secrets Operator, clés `legalflow/<clé>`). Alternative : Sealed Secrets.

### Sauvegardes et restauration

`base/backups.yaml` : un `CronJob` `pg_dump -Fc` par base à 02:00 et la copie des documents à 02:30 sur le volume `legalflow-backups` (50 Gi), rétention 14 jours pour les bases. **Copiez ce volume hors du cluster** (snapshot du fournisseur, rclone…).

Restauration d’une base :
```bash
kubectl -n legalflow scale deploy/case-service --replicas=0
kubectl -n legalflow run restore --rm -it --image=postgres:17-alpine --overrides='...monter legalflow-backups...' -- \
  pg_restore -h case-db -U case_user -d case_db --clean --if-exists /backup/case-db/case_db-AAAA-MM-JJ.dump
```

## 4. Livraison continue

* `ci.yml` : tests, lint, rendu des pages, migrations, validité Compose et Kubernetes, **pile complète + parcours de bout en bout + vérification Prometheus / Grafana** (PR vers `main`).
* `cd.yml` (tag `v*`) : 13 images, **scan Trivy bloquant**, publication GHCR, puis déploiement optionnel :
  * Kubernetes : variable `DEPLOY_ENABLED=true` + secret `KUBE_CONFIG` ;
  * Serveur Docker : variable `DEPLOY_COMPOSE_ENABLED=true` + secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (le serveur doit contenir le dépôt dans `/opt/legalflow` et `.env.prod`).

## 5. Base de données : Flyway

* Chaque service PostgreSQL embarque `db/migration/V1__baseline_schema.sql` puis `V2…`.
* **Base neuve** : V1 puis V2 s’exécutent. **Base existante** (avant Flyway) : « baseline » automatique à V1, puis V2+.
* `ddl-auto: validate` : Hibernate vérifie le schéma au démarrage. Secours : `JPA_DDL_AUTO=update`. `FLYWAY_ENABLED=false` désactive Flyway.
* Nouvelle évolution : ajoutez `V3__description.sql` ; ne modifiez jamais un script déjà appliqué.

## 6. Supervision

Chaque service expose `/actuator/prometheus` (jamais exposé par l’Ingress). Alertes : `infrastructure/monitoring/alerts.yml`. Tableaux de bord Grafana : `infrastructure/monitoring/grafana/dashboards/` (chargés automatiquement).
