#!/usr/bin/env bash
# Démarre TOUTE la plateforme LegalFlow (Docker Compose) et attend qu'elle soit prête.
#   ./start.sh            démarrage (construit les images au besoin)
#   ./start.sh --reset    repart de zéro (efface bases, realm Keycloak et fichiers)
set -euo pipefail
cd "$(dirname "$0")/infrastructure"

command -v docker >/dev/null 2>&1 || { echo "Docker est requis : https://docs.docker.com/get-docker/"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 est requis (docker compose ...)."; exit 1; }

if [[ "${1:-}" == "--reset" ]]; then
  echo ">> Remise à zéro (volumes supprimés)..."
  docker compose down --volumes --remove-orphans
fi

echo ">> Construction et démarrage des conteneurs (la première fois : 10 à 20 minutes)..."
docker compose up -d --build

echo ">> Attente des services..."
deadline=$(( $(date +%s) + 1500 ))
until curl -fsS http://localhost:8080/realms/legalflow/.well-known/openid-configuration >/dev/null 2>&1 \
   && curl -fsS http://localhost:9000/actuator/health >/dev/null 2>&1 \
   && curl -fsS http://localhost:8091/actuator/health >/dev/null 2>&1 \
   && curl -fsS http://localhost:5173/healthz >/dev/null 2>&1; do
  if (( $(date +%s) > deadline )); then
    echo "Délai dépassé. Voir : docker compose ps  /  docker compose logs <service>"
    exit 1
  fi
  sleep 5
  printf '.'
done
echo

if command -v pwsh >/dev/null 2>&1; then
  echo ">> Création des comptes de démonstration (client-a, secrétaire, avocats)..."
  pwsh -NoLogo -NoProfile -File scripts/seed-keycloak-users.ps1 >/dev/null 2>&1 || echo "   (comptes de démonstration : voir README, section « Données de démonstration »)"
fi

cat <<'MSG'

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

  Arrêter : (cd infrastructure && docker compose down)      Tout effacer : ./start.sh --reset
MSG
