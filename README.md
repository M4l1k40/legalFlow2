# LegalFlow

> **Là où chaque dossier trouve sa juste mesure.**
> Plateforme SaaS multi-cabinets de gestion juridique : dossiers, procédures judiciaires, échéances, documents, facturation et relation client, dans un espace raffiné, sécurisé et bilingue (français · العربية).

[![CI](https://github.com/M4l1k40/legalFlow2/actions/workflows/ci.yml/badge.svg)](https://github.com/M4l1k40/legalFlow2/actions/workflows/ci.yml)

## Sommaire

1. [Ce que fait LegalFlow](#1-ce-que-fait-legalflow)
2. [Démarrage en 3 minutes](#2-démarrage-en-3-minutes)
3. [Parcours à essayer, pas à pas](#3-parcours-à-essayer-pas-à-pas)
4. [Architecture](#4-architecture)
5. [Configuration](#5-configuration)
6. [Développement](#6-développement)
7. [Tests et qualité](#7-tests-et-qualité)
8. [CI/CD](#8-cicd)
9. [Supervision (Prometheus et Grafana)](#9-supervision-prometheus-et-grafana)
10. [Mise en production](#10-mise-en-production)
11. [Sécurité](#11-sécurité)
12. [Dépannage](#12-dépannage)
13. [Structure du dépôt](#13-structure-du-dépôt)
14. [Limites connues](#14-limites-connues)

---

## 1. Ce que fait LegalFlow

LegalFlow met en relation des **cabinets d’avocats** et leurs **clients** sur une même plateforme, chaque cabinet ne voyant **que ses propres données** (isolation par identifiant de cabinet, `lawFirmId`, porté par chaque jeton de connexion).

### Les espaces

| Espace | Qui | Ce qu’il permet |
|---|---|---|
| **Page d’accueil** (publique) | Tout visiteur | Présente la plateforme, ses services, comment s’inscrire ; thème clair / sombre ; français / arabe |
| **Plateforme** (`/platform`) | Administrateur de la plateforme | Examine les candidatures des cabinets (justificatif d’exercice), valide ou refuse, gère l’annuaire |
| **Portail client** (`/portal`) | Client inscrit, sans cabinet | Parcourt l’annuaire des cabinets vérifiés, envoie une demande de service, suit les réponses |
| **Cabinet — administrateur** (`/admin`) | Administrateur d’un cabinet | Crée les comptes avocats / secrétaires / clients, vue d’ensemble, facturation |
| **Cabinet — avocat** (`/lawyer`) | Avocat | Clients, dossiers, procédures et audiences, échéances, rendez-vous, documents, consultations, factures, demandes d’accès |
| **Cabinet — secrétaire** (`/secretary`) | Secrétaire | Dossiers, rendez-vous, documents, paiements, demandes d’accès |
| **Cabinet — client** (`/client`) | Client d’un cabinet | Ses dossiers, procédures, documents partagés, rendez-vous, factures, consultations |

### Inscription : deux parcours différents

* **Client** : formulaire (prénom, nom, e-mail, téléphone, mot de passe) → **e-mail de confirmation** → connexion → annuaire des cabinets → demande de service → le cabinet **accepte** → l’espace client du cabinet s’ouvre.
* **Cabinet** : formulaire en 4 étapes (cabinet, **autorisation d’exercer + justificatif PDF/image**, responsable du compte, récapitulatif) → l’**administrateur de la plateforme vérifie** → à la validation, **l’espace du cabinet et le compte de son administrateur sont créés automatiquement** et un e-mail l’invite à définir son mot de passe → il crée ensuite les comptes de ses avocats et secrétaires.

### Fonctionnalités métier

Dossiers (statuts, avocat responsable, historique) · suivi judiciaire (tribunaux, juges, procédures, audiences) · échéances avec rappels automatiques **J-7 / J-3 / J-1** · rendez-vous avec rappel **24 h avant** · documents à trois niveaux de visibilité · facturation (émise, payée, en retard) · consultations client → avocat · notifications e-mail et dans l’application · supervision Prometheus / Grafana.

---

## 2. Démarrage en 3 minutes

### Prérequis

* **Docker** avec Docker Compose v2 (Docker Desktop sous Windows / macOS) — **8 Go de RAM** alloués à Docker (28 conteneurs).
* Rien d’autre : tout est configuré automatiquement (Keycloak, bases, comptes de service, e-mails de test, supervision).

### Windows (PowerShell)

```powershell
git clone https://github.com/M4l1k40/legalFlow2.git
cd legalFlow2
.\start.ps1
```

### Linux / macOS / WSL

```bash
git clone https://github.com/M4l1k40/legalFlow2.git
cd legalFlow2
./start.sh
```

Le script construit les images (**10 à 20 minutes la première fois**), démarre tout, **attend que tout soit prêt**, crée les comptes de démonstration et affiche les adresses. Pour repartir de zéro : `.\start.ps1 -Reset` / `./start.sh --reset`.

> Sans le script : `cd infrastructure && docker compose up -d --build`

### Adresses

| Quoi | URL | Identifiants |
|---|---|---|
| **Application** | http://localhost:5173 | voir ci-dessous |
| API (gateway) | http://localhost:9000 | jeton Keycloak |
| Keycloak (administration) | http://localhost:8080 | `admin` / `admin` |
| **E-mails de test (Mailpit)** | http://localhost:8025 | — (reçoit tous les e-mails de la plateforme) |
| Grafana | http://localhost:3000 | `admin` / `admin` |
| Prometheus | http://localhost:9090 | — |

### Comptes de démonstration (développement uniquement — mot de passe = identifiant)

| Compte | Rôle |
|---|---|
| `platform-admin` | Administrateur de la plateforme (valide les cabinets) |
| `admin` | Administrateur du cabinet de démonstration |
| `lawyer-a`, `lawyer-a2` | Avocats du cabinet de démonstration |
| `secretary-a` | Secrétaire du cabinet de démonstration |
| `lawyer-b` | Avocat d’un **autre** cabinet (pour vérifier l’isolation) |

---

## 3. Parcours à essayer, pas à pas

Ces parcours se testent entièrement en local : **tous les e-mails arrivent dans Mailpit** (http://localhost:8025).

### A. Inscrire un cabinet et créer son espace

1. Ouvrez http://localhost:5173 → **« J’inscris mon cabinet »**.
2. Remplissez les 4 étapes ; à l’étape 2, joignez un PDF ou une image (5 Mo maximum) comme justificatif. Envoyez.
3. Mailpit : vous recevez l’**accusé de réception**.
4. Connectez-vous en `platform-admin` → **Candidatures** → ouvrez la candidature, consultez le justificatif → **« Valider et créer l’espace »**.
5. Mailpit : l’e-mail d’**invitation** (« Mettre à jour votre compte ») est envoyé au responsable du cabinet. Ouvrez le lien, choisissez un mot de passe.
6. Connectez-vous avec ce compte : vous êtes **administrateur du nouveau cabinet** (menu **Utilisateurs** pour créer avocats et secrétaires).

> Un refus est aussi possible : le bouton **Refuser** envoie un e-mail avec le motif.

### B. Un client trouve un cabinet

1. **« Je cherche un avocat »** → inscription client.
2. Mailpit : ouvrez le **lien de confirmation**. (Tant que ce lien n’est pas ouvert, la connexion est refusée.)
3. Connectez-vous → **Annuaire** : le cabinet validé en A apparaît (filtres ville / domaine).
4. **« Voir et demander un service »** → objet + description → envoyez.
5. Connectez-vous côté cabinet (administrateur ou avocat) → **Demandes d’accès** → ouvrez la demande → **Accepter**.
6. Le client reçoit un e-mail ; **après reconnexion**, il accède à l’espace client du cabinet (dossiers, documents, factures…).

### C. Vérifier l’isolation entre cabinets

Connectez-vous avec `lawyer-b` (autre cabinet) : il ne voit ni les clients, ni les demandes, ni les dossiers du cabinet de démonstration.

### D. Langue et thème

Boutons **FR / العربية** et **soleil / lune** (en-tête). Toute l’interface — pages, formulaires, messages d’erreur, statuts — est traduite en arabe (mise en page de droite à gauche) ; la langue choisie est mémorisée et la page de connexion Keycloak s’affiche dans la même langue.

---

## 4. Architecture

```
Navigateur ──► Frontend React (nginx :5173)
                    │  JWT (Bearer)
                    ▼
           Gateway Spring Cloud (:9000) ◄──► Keycloak (:8080)
   ┌───────────┬───────────┬───────────┬──────────┬───────────┐
 client      case      judicial    document   deadline    billing
 :8081       :8082     :8084       :8085      :8086       :8088
 appointment consultation notification   user      platform
 :8083       :8089      :8087           :8090     :8091
        (1 base PostgreSQL par service — Flyway)
              ▲                 │
     RabbitMQ (événements) ─────┘            Mailpit (e-mails de test)
     Prometheus ─► Grafana : supervision de tous les services
```

| Service | Rôle |
|---|---|
| **gateway** | Point d’entrée unique : CORS, validation des JWT, routage `/api/...` |
| **platform-service** | **Inscription** client et cabinet, **validation** des cabinets, annuaire, **demandes de service** |
| **user-service** | Comptes des cabinets (avocats, secrétaires, clients) via l’API d’administration de Keycloak |
| **client / case / judicial / document / deadline / appointment / billing / consultation** | Domaines métier, chacun avec sa base |
| **notification-service** | Consomme les événements RabbitMQ → e-mail, WhatsApp, notifications dans l’application |
| **Keycloak** | Authentification OpenID Connect, rôles, e-mails de vérification / d’invitation |

Rôles Keycloak : `PLATFORM_ADMIN`, `PLATFORM_CLIENT` (client inscrit sans cabinet), `ADMIN`, `LAWYER`, `SECRETARY`, `CLIENT`.

### Événements publiés (RabbitMQ)

| Service | Événements |
|---|---|
| case, consultation | dossier, consultation |
| appointment | création, modification, annulation, **rappel 24 h** |
| billing | facture émise, paiement reçu, **facture en retard** |
| judicial | procédure enregistrée, changement de statut, audience |
| deadline | échéance créée, **J-7 / J-3 / J-1**, dépassée |

Aucun montant ni contenu sensible ne transite par le broker.

---

## 5. Configuration

**Aucune configuration n’est nécessaire en développement.** `.env.example` liste les variables facultatives (toutes commentées, avec leur valeur par défaut). Copiez-le en `.env` seulement pour en changer une.

### Keycloak : entièrement automatique

Le realm `legalflow` est **importé au premier démarrage** depuis `infrastructure/keycloak/legalflow-realm.json` : rôles, clients (frontend, gateway, comptes de service), profil utilisateur (`lawFirmId`, `clientId`, `phone`), actions requises, SMTP (Mailpit), langues FR/AR et comptes de démonstration. **Aucun script manuel.**

* Le fichier est généré par `python3 infrastructure/keycloak/build_realm.py` (idempotent) — modifiez le script, pas le JSON.
* L’import n’a lieu que sur un volume Keycloak vierge : après une mise à jour du realm, faites `./start.sh --reset`.

### E-mails

* **Développement** : tout part vers **Mailpit** (http://localhost:8025) — rien ne sort de votre machine.
* **Réel** : variables `MAIL_*` (platform-service, notification-service) et `SMTP_*` (Keycloak, en production). Voir `.env.prod.example`.

### Variables importantes

| Variable | Rôle | Défaut dev |
|---|---|---|
| `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` | Origine publique du frontend (liens des e-mails, CORS) | `http://localhost:5173` |
| `VITE_API_URL` / `VITE_KEYCLOAK_URL` | Adresses vues par le navigateur (figées dans le bundle au build) | `localhost:9000` / `:8080` |
| `JPA_DDL_AUTO` | `validate` (défaut) ; `update` en secours | `validate` |
| `FLYWAY_ENABLED` | Migrations de schéma | `true` |

---

## 6. Développement

### Frontend (React 19 · Vite · Tailwind 4)

```bash
cd frontend
npm ci
npm run dev          # http://localhost:5173 (arrêtez avant le conteneur frontend : même port)
```

* L’interface appelle la gateway (`VITE_API_URL`), à lancer avec `docker compose up -d` sans le service `frontend`.
* **Traduction** : écrivez les textes **en français** dans le JSX ; l’arabe est appliqué au rendu par `src/i18n/jsx-runtime.js` à partir du dictionnaire `src/i18n/phrases.ar.js`. Voir [`docs/I18N.md`](docs/I18N.md) pour ajouter un texte.
* **Design** : jetons de couleurs et polices dans `src/index.css` (marine, or, ivoire ; thème sombre par inversion des échelles).

### Backend (Java 21 · Spring Boot 3.5)

```bash
cd infrastructure/legalflow-events && mvn -B install        # bibliothèque d'événements (une fois)
cd ../../backend/services/platform-service && mvn -B verify  # exemple : un module
```

Un module = un dossier dans `backend/services/` (la gateway est dans `backend/gateway/`).

### Migrations de base de données (Flyway)

* Scripts dans `src/main/resources/db/migration/` de chaque service : `V1__baseline_schema.sql` puis `V2…`.
* **Jamais** modifier un script déjà appliqué : ajoutez `V3__description.sql`.
* Hibernate est en mode `validate` : il vérifie le schéma au démarrage.
* `python3 infrastructure/scripts/check-migrations.py` rejoue tous les scripts sur un vrai PostgreSQL et compare entités et colonnes (lancé aussi par la CI).

### Ajouter un service

Dossier avec `pom.xml`, `Dockerfile` → bloc dans `infrastructure/docker-compose.yml` → cible dans `monitoring/prometheus.yml` → lignes dans les matrices de `ci.yml` / `cd.yml` → `make generate` (régénère Kubernetes et le Compose de production).

---

## 7. Tests et qualité

| Quoi | Commande |
|---|---|
| Frontend : lint + tests + rendu de toutes les pages (FR et AR) + build | `cd frontend && npm run lint && npm test && npm run smoke && npm run build` |
| Un module backend | `cd backend/services/<module> && mvn -B verify` |
| Migrations vs entités | `python3 infrastructure/scripts/check-migrations.py` |
| **Parcours complet** (inscription → validation → demande → acceptation, isolation, refus…) | `pip install requests && python3 infrastructure/scripts/e2e-platform.py` (pile démarrée) |
| Scénarios métier PowerShell | `infrastructure/scripts/test-*.ps1` (pile démarrée) |

---

## 8. CI/CD

| Workflow | Déclencheur | Contenu |
|---|---|---|
| **`ci.yml`** | push / PR vers `main`, `develop` | Bibliothèque d’événements · **12 modules backend** (matrice) · frontend (lint, tests, rendu, build) · **config** (migrations sur PostgreSQL, fichiers générés à jour, validité Compose + Kubernetes) · **intégration** : pile Docker complète + tests de bout en bout + vérification Prometheus / Grafana (PR vers `main`) · analyses de sécurité · `ci-ok` (vérification unique pour la protection de branche) |
| **`cd.yml`** | tag `v*` ou manuel | Construction des **13 images**, **scan Trivy bloquant** (HIGH/CRITICAL corrigeables), publication sur **GHCR** ; déploiement **optionnel** Kubernetes ou serveur Docker Compose (SSH) |
| `security.yml` | appelé par la CI | Analyses de sécurité |

**Publier une version** : `git tag v1.0.0 && git push --tags`.

**Activer le déploiement automatique** (Paramètres du dépôt → *Secrets and variables*) :
* Kubernetes : variable `DEPLOY_ENABLED=true`, secret `KUBE_CONFIG` (kubeconfig en base64).
* Serveur Docker : variable `DEPLOY_COMPOSE_ENABLED=true`, secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`.

---

## 9. Supervision (Prometheus et Grafana)

Automatique : chaque service expose `/actuator/prometheus` ; Prometheus collecte les 12 services ; Grafana (http://localhost:3000, `admin`/`admin`) charge **deux tableaux de bord** sans configuration :

* **LegalFlow — Vue d’ensemble** : services en ligne, requêtes/s, taux d’erreurs 5xx, latence p95, mémoire, CPU.
* **LegalFlow — Détail d’un service** : choisissez un service (menu déroulant) → routes, codes de réponse, JVM, threads, ramasse-miettes.

Alertes Prometheus (`infrastructure/monitoring/alerts.yml`) : service arrêté, > 5 % d’erreurs 5xx, latence p95 > 1 s, mémoire > 90 %.

---

## 10. Mise en production

Détails complets : [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### Un serveur (Docker Compose)

```bash
cp .env.prod.example .env.prod     # remplacez TOUTES les valeurs (openssl rand -base64 32)
cd infrastructure
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file ../.env.prod up -d --build
```

`docker-compose.prod.yml` (généré) : **seuls gateway, Keycloak et frontend sont exposés** (à placer derrière un reverse proxy TLS) ; le démarrage **échoue** s’il manque un secret ; Keycloak passe en mode production avec sa base PostgreSQL et le **realm de production** (aucun compte de démonstration, connexion par mot de passe directe désactivée, secrets et SMTP lus dans l’environnement).

**Premier administrateur de la plateforme** : dans la console Keycloak (realm `legalflow`), créez un utilisateur et donnez-lui le rôle `PLATFORM_ADMIN`.

### Kubernetes

```bash
cd infrastructure/kubernetes
cp secrets.example.yaml secrets.yaml     # remplacez chaque REPLACE_ME ; ne pas committer
kubectl apply -f base/namespace.yaml && kubectl apply -f secrets.yaml && kubectl apply -k base
```

Base kustomize générée : 10 PostgreSQL, Keycloak, RabbitMQ, 12 services, frontend, Prometheus, Grafana, Ingress TLS avec limitation de débit, NetworkPolicies, HPA, PDB, **sauvegardes quotidiennes** (bases + documents). Variante secrets gérés : `overlays/external-secrets`. Adaptez les domaines (`*.legalflow.example.com`) dans `generate.py`.

---

## 11. Sécurité

* **Isolation par cabinet** à chaque requête (identifiant lu dans le jeton, jamais dans la requête) ; références croisées vérifiées entre services.
* **Routes publiques** (inscription) : limitation de débit par IP, validation stricte, justificatif contrôlé (type, taille **et signature réelle du fichier**), aucune donnée interne exposée par l’annuaire.
* **Production** : ports internes non publiés, secrets obligatoires, realm durci, scan Trivy bloquant, NetworkPolicies.
* Registre des constats et corrections : [`docs/security-findings.md`](docs/security-findings.md).

---

## 12. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| `no configuration file provided` | Commande lancée à la racine | Utilisez `./start.sh` / `.\start.ps1`, ou `cd infrastructure` |
| Les services ne démarrent pas / redémarrent en boucle | Mémoire insuffisante | Donnez 8 Go à Docker Desktop ; `docker compose logs <service>` |
| Un service s’arrête avec une erreur de **schéma** | `validate` détecte un écart | Envoyez l’erreur ; en secours `JPA_DDL_AUTO=update` |
| « Invalid redirect URI » | Frontend ouvert sur une autre adresse | Utilisez `http://localhost:5173` |
| « Service momentanément indisponible » à l’inscription, ou « Erreur 503 : Could not obtain a Keycloak service account token » (liste des utilisateurs) | Volume Keycloak ancien : les secrets des comptes de service ne correspondent plus | Relancez `docker compose up -d --build` (le conteneur `keycloak-sync` resynchronise les secrets) ; sinon `.\start.ps1 -Reset`. Cause exacte : `docker compose logs user-service platform-service keycloak-sync --tail 50` |
| `required variable ... is missing a value` | Fichier de production lancé avec un `.env.prod` vide | En local, n’utilisez pas le compose de production. Sinon `.\scripts\make-env-prod.ps1` (ou `./scripts/make-env-prod.sh`) génère les secrets |
| `./start.sh` ne fait rien dans PowerShell | Script bash | Utilisez `.\start.ps1` |
| Je ne vois pas les nouveaux rôles / comptes après une mise à jour | Le realm n’est importé que sur un volume vierge | `./start.sh --reset` |
| Pas d’e-mail de confirmation | Normal en local | Ouvrez Mailpit : http://localhost:8025 |
| Connexion refusée juste après l’inscription | Adresse e-mail non confirmée | Ouvrez le lien reçu (Mailpit) |
| Port déjà utilisé (5173, 9000…) | Autre programme / `npm run dev` | Arrêtez-le (le conteneur frontend remplace `npm run dev`) |
| Le client accepté voit encore le portail | Jeton non renouvelé | Se déconnecter puis se reconnecter |

---

## 13. Structure du dépôt

```
backend/
  gateway/                 passerelle (routes, CORS, JWT)
  services/<service>/      11 microservices (dont platform-service)
frontend/                  React (pages publiques, portail, plateforme, 4 espaces cabinet)
  src/i18n/                traductions (FR structuré + moteur de rendu arabe)
infrastructure/
  docker-compose.yml       toute la pile (dev) · docker-compose.prod.yml (généré)
  keycloak/                realm de dev (build_realm.py) et de production (make_prod_realm.py)
  kubernetes/              manifestes générés (generate.py) + overlays
  monitoring/              Prometheus, alertes, Grafana (tableaux de bord)
  legalflow-events/        bibliothèque d'événements partagée
  scripts/                 tests de bout en bout, migrations, génération
docs/                      déploiement, sécurité, i18n, plateforme
.github/workflows/         ci.yml · cd.yml · security.yml
start.sh · start.ps1       démarrage en une commande
```

---

## 14. Limites connues

* **Notifications judiciaires** : seule la personne qui agit est notifiée (limite du consommateur de notifications) ; le client n’est pas prévenu d’une audience.
* **Rappels d’échéance automatiques** : adressés à l’auteur de l’échéance en rôle avocat.
* **Un client appartient à un seul cabinet** (un compte = un cabinet) ; accepter une demande annule ses autres demandes en attente.
* **Paiement en ligne** : non fourni ; le client consulte ses factures et règle auprès du cabinet.
* **Stockage des documents** sur volume local (un seul exemplaire de `document-service`).
* **Tribunaux historiques** (avant l’isolation par cabinet) : partagés en lecture seule ; chaque cabinet crée les siens.
* Pas de CAPTCHA sur l’inscription (limitation de débit par IP uniquement).

---

*Documentation détaillée : [`docs/PLATFORM.md`](docs/PLATFORM.md) (parcours et API d’inscription) · [`docs/I18N.md`](docs/I18N.md) · [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) · [`docs/security-findings.md`](docs/security-findings.md).*

> **Diagnostic rapide** : `.\scripts\diagnose.ps1` (ou `-Fix`) teste les comptes de service Keycloak, dit exactement pourquoi
> le jeton est refusé et resynchronise les secrets. Les candidatures de cabinets sont désormais enregistrées même si Keycloak
> est momentanément injoignable ; elles apparaissent dans **platform-admin → Candidatures** (compte `platform-admin`,
> et non l’administrateur d’un cabinet).

> **Kubernetes en local (démo)** : `.\scripts\k8s-local.ps1 up` — voir `docs/KUBERNETES-LOCAL.md`.
