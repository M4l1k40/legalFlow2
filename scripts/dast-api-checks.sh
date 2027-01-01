#!/usr/bin/env bash
# Contrôles de sécurité dynamiques (DAST) sur l'application en marche : accès sans jeton, mauvais rôle, jeton falsifié,
# CORS, exposition des endpoints Actuator et en-têtes HTTP. Les contrôles « strict » font échouer le script ;
# les contrôles « avertissement » (en-têtes) sont seulement signalés.
#
# Variables : GATEWAY_URL, KEYCLOAK_URL, FRONTEND_URL, SERVICE_PORTS (ports des services, exposés sur l'hôte).
set -u

GATEWAY="${GATEWAY_URL:-http://localhost:9000}"
KEYCLOAK="${KEYCLOAK_URL:-http://localhost:8080}"
FRONTEND="${FRONTEND_URL:-http://localhost:5173}"
SERVICE_HOST="${SERVICE_HOST:-http://localhost}"
SERVICE_PORTS="${SERVICE_PORTS:-8081 8082 8083 8084 8085 8086 8087 8088 8089 8090}"
RANDOM_ID="00000000-0000-0000-0000-000000000001"

failures=0
warnings=0
rows=""

record() { # niveau nom attendu obtenu résultat
  # "401|403" casserait le tableau Markdown : on l'affiche "401 ou 403".
  local shown="${3//|/ ou }"
  rows+="| $1 | $2 | $shown | $4 | $5 |"$'\n'
  case "$5" in
    FAIL) failures=$((failures + 1)); echo "::error::$2 (attendu $3, obtenu $4)";;
    WARN) warnings=$((warnings + 1)); echo "::warning::$2 (attendu $3, obtenu $4)";;
  esac
}

http_code() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@" 2>/dev/null || echo 000; }

expect_code() { # niveau nom regex-des-codes-acceptés curl-args…
  local level="$1" name="$2" accepted="$3"; shift 3
  local code; code="$(http_code "$@")"
  if [[ "$code" =~ ^($accepted)$ ]]; then record "$level" "$name" "$accepted" "$code" PASS
  elif [[ "$level" == strict ]]; then record "$level" "$name" "$accepted" "$code" FAIL
  else record "$level" "$name" "$accepted" "$code" WARN; fi
}

get_token() { # utilisateur mot-de-passe (comptes de démonstration : mot de passe = identifiant)
  curl -s --max-time 20 -d grant_type=password -d client_id=legalflow-frontend \
    -d "username=$1" -d "password=$2" \
    "$KEYCLOAK/realms/legalflow/protocol/openid-connect/token" 2>/dev/null |
    python3 -c 'import sys, json
try:
    print(json.load(sys.stdin).get("access_token", ""))
except Exception:
    print("")'
}

LAWYER_TOKEN="$(get_token lawyer-a lawyer-a)"
SECRETARY_TOKEN="$(get_token secretary-a secretary-a)"
if [[ -z "$LAWYER_TOKEN" || -z "$SECRETARY_TOKEN" ]]; then
  echo "::error::Impossible d'obtenir un jeton Keycloak pour lawyer-a / secretary-a (utilisateurs de démonstration absents ?)."
  exit 1
fi

# 1. Aucune route protégée ne répond sans jeton.
for path in /api/cases /api/clients /api/invoices /api/appointments /api/notifications \
            "/api/documents/case/$RANDOM_ID" /api/platform/admin/stats; do
  expect_code strict "Sans jeton : GET $path" "401|403" "$GATEWAY$path"
done

# 2. Jeton invalide ou falsifié.
expect_code strict "Jeton aléatoire : GET /api/cases" "401|403" -H "Authorization: Bearer not-a-token" "$GATEWAY/api/cases"
FORGED="$(printf '%s' "$LAWYER_TOKEN" | python3 -c '
import sys, base64
token = sys.stdin.read().strip()
b64 = lambda raw: base64.urlsafe_b64encode(raw).rstrip(b"=").decode()
header = b64(b"{\"alg\":\"none\",\"typ\":\"JWT\"}")
payload = token.split(".")[1]
print(header + "." + payload + ".")')"
expect_code strict "Jeton non signé (alg=none) : GET /api/cases" "401|403" -H "Authorization: Bearer $FORGED" "$GATEWAY/api/cases"

# 3. Un rôle ne peut pas appeler ce qui est réservé à un autre.
expect_code strict "Avocat → liste des utilisateurs (ADMIN seulement)" "403" -H "Authorization: Bearer $LAWYER_TOKEN" "$GATEWAY/api/users"
expect_code strict "Avocat → statistiques de la plateforme (PLATFORM_ADMIN)" "403" -H "Authorization: Bearer $LAWYER_TOKEN" "$GATEWAY/api/platform/admin/stats"
expect_code strict "Avocat → suppression d'une facture (ADMIN seulement)" "403" -X DELETE -H "Authorization: Bearer $LAWYER_TOKEN" "$GATEWAY/api/invoices/$RANDOM_ID"
expect_code strict "Secrétaire → suppression d'une facture (ADMIN seulement)" "403" -X DELETE -H "Authorization: Bearer $SECRETARY_TOKEN" "$GATEWAY/api/invoices/$RANDOM_ID"

# 4. CORS : une origine inconnue ne doit pas être autorisée.
cors="$(curl -s -i --max-time 20 -X OPTIONS -H 'Origin: https://evil.example' -H 'Access-Control-Request-Method: GET' "$GATEWAY/api/cases" 2>/dev/null | tr -d '\r')"
if grep -qi -E '^access-control-allow-origin: (\*|https://evil\.example)' <<<"$cors"; then
  record strict "CORS : origine étrangère refusée" "refusée" "autorisée" FAIL
else
  record strict "CORS : origine étrangère refusée" "refusée" "refusée" PASS
fi

# 5. Actuator : seul /health peut répondre sans jeton (passerelle et services).
for path in /actuator/env /actuator/heapdump /actuator/beans /actuator/configprops; do
  expect_code strict "Passerelle : GET $path" "401|403|404" "$GATEWAY$path"
  for port in $SERVICE_PORTS; do
    expect_code strict "Service :$port : GET $path" "401|403|404" "$SERVICE_HOST:$port$path"
  done
done

# 6. En-têtes de sécurité (avertissements : à corriger progressivement).
header_check() { # nom url en-tête
  if curl -s -I --max-time 20 "$2" 2>/dev/null | tr -d '\r' | grep -qi "^$3:"; then
    record warn "$1 : en-tête $3" "présent" "présent" PASS
  else
    record warn "$1 : en-tête $3" "présent" "absent" WARN
  fi
}
for header in X-Content-Type-Options Content-Security-Policy X-Frame-Options Referrer-Policy; do
  header_check "Frontend" "$FRONTEND" "$header"
done
header_check "Passerelle" "$GATEWAY/actuator/health" X-Content-Type-Options

summary=$'### Contrôles DAST (API)\n\n| Niveau | Contrôle | Attendu | Obtenu | Résultat |\n| --- | --- | --- | --- | --- |\n'"$rows"
printf '%s\n' "$summary"
[[ -n "${GITHUB_STEP_SUMMARY:-}" ]] && printf '%s\n' "$summary" >> "$GITHUB_STEP_SUMMARY"
echo "Échecs : $failures — avertissements : $warnings"
(( failures == 0 ))
