#!/usr/bin/env bash
# Génère .env.prod avec des secrets aléatoires :  ./scripts/make-env-prod.sh [--force]
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.env.prod"
[[ -f "$target" && "${1:-}" != "--force" ]] && { echo ".env.prod existe déjà (--force pour écraser)"; exit 1; }
while IFS= read -r line; do
  case "$line" in
    KEYCLOAK_ADMIN_USER=)            echo "KEYCLOAK_ADMIN_USER=kcadmin" ;;
    MAIL_USERNAME=|MAIL_PASSWORD=)   echo "$line" ;;
    [A-Z0-9_]*=)                     echo "${line}$(openssl rand -hex 24)" ;;
    *)                               echo "$line" ;;
  esac
done < "$root/.env.prod.example" > "$target"
echo "OK : $target créé. Renseignez les adresses publiques et le SMTP."
