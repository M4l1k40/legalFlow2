#!/usr/bin/env bash
# Resynchronise Keycloak avec ce que les microservices attendent (développement uniquement).
#
# Pourquoi : le realm n'est importé que sur un volume Keycloak vierge. Si le volume date d'une ancienne version,
# les secrets des comptes de service ne correspondent plus à ceux des services et tout échoue en
# « 503 – Could not obtain a Keycloak service account token ». Ce script, idempotent, répare cela
# à chaque `docker compose up` : realm manquant, secrets, comptes de service et rôles d'administration.
set -uo pipefail

KC=/opt/keycloak/bin/kcadm.sh
CFG=/tmp/kcadm.config
SERVER="${KC_SERVER:-http://keycloak:8080}"
REALM="${KC_REALM:-legalflow}"
ADMIN_USER="${KEYCLOAK_ADMIN:-admin}"
ADMIN_PASS="${KEYCLOAK_ADMIN_PASSWORD:-admin}"
kc() { "$KC" "$@" --config "$CFG"; }

echo "[keycloak-sync] connexion à ${SERVER} ..."
ok=0
for i in $(seq 1 30); do
  if kc config credentials --server "$SERVER" --realm master --user "$ADMIN_USER" --password "$ADMIN_PASS" >/dev/null 2>&1; then ok=1; break; fi
  sleep 3
done
if [ "$ok" != 1 ]; then
  echo "[keycloak-sync] ECHEC : connexion administrateur impossible (mot de passe admin différent de « admin » ?)."
  echo "[keycloak-sync] Remède : start.ps1 -Reset (efface le volume Keycloak) ou définissez KEYCLOAK_ADMIN_PASSWORD."
  exit 1
fi

if ! kc get "realms/${REALM}" >/dev/null 2>&1; then
  echo "[keycloak-sync] realm '${REALM}' absent : import depuis le fichier"
  kc create realms -f /sync/legalflow-realm.json || { echo "[keycloak-sync] ECHEC de l'import du realm"; exit 1; }
fi

# client:secret:donne-les-roles-d-administration
CLIENTS=(
  "legalflow-user-service:${KEYCLOAK_ADMIN_CLIENT_SECRET:-dev-only-user-service-secret}:yes"
  "legalflow-platform-service:${PLATFORM_SERVICE_CLIENT_SECRET:-dev-only-platform-service-secret}:yes"
  "legalflow-notification-service:${NOTIFICATION_SERVICE_CLIENT_SECRET:-dev-only-notification-service-secret}:no"
)
status=0
for entry in "${CLIENTS[@]}"; do
  IFS=':' read -r cid secret admin <<<"$entry"
  id=$(kc get clients -r "$REALM" -q "clientId=${cid}" --fields id --format csv --noquotes 2>/dev/null | head -n1 | tr -d '\r')
  if [ -z "$id" ]; then
    echo "[keycloak-sync] client ${cid} absent : création"
    kc create clients -r "$REALM" -s "clientId=${cid}" -s enabled=true -s publicClient=false \
      -s serviceAccountsEnabled=true -s standardFlowEnabled=false -s directAccessGrantsEnabled=false \
      -s "secret=${secret}" >/dev/null || { status=1; continue; }
  else
    kc update "clients/${id}" -r "$REALM" -s enabled=true -s publicClient=false -s serviceAccountsEnabled=true \
      -s "secret=${secret}" >/dev/null || { echo "[keycloak-sync] ECHEC mise à jour ${cid}"; status=1; continue; }
    echo "[keycloak-sync] client ${cid} : secret et compte de service resynchronisés"
  fi
  if [ "$admin" = yes ]; then
    kc add-roles -r "$REALM" --uusername "service-account-${cid}" --cclientid realm-management \
      --rolename manage-users --rolename view-users --rolename query-users --rolename view-realm >/dev/null 2>&1 \
      && echo "[keycloak-sync] rôles d'administration accordés à ${cid}" \
      || echo "[keycloak-sync] (rôles déjà présents pour ${cid})"
  fi
done

[ "$status" = 0 ] && echo "[keycloak-sync] terminé : Keycloak est cohérent avec les services." || echo "[keycloak-sync] terminé avec des erreurs."
exit "$status"
