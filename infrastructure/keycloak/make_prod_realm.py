#!/usr/bin/env python3
"""Construit le realm Keycloak de PRODUCTION à partir du realm de développement.

Différences (SEC-13, SEC-16) :
  * aucun utilisateur de test importé (seuls les comptes de service sont conservés) ;
  * SMTP réel lu dans l'environnement (SMTP_HOST, SMTP_PORT, SMTP_FROM, SMTP_AUTH, SMTP_USER, SMTP_PASSWORD, SMTP_SSL, SMTP_STARTTLS) ;
  * le client public `legalflow-frontend` n'autorise plus le grant « password » (les scripts de test ne marchent plus
    en production : c'est voulu, les identifiants ne doivent pas transiter par une application) ;
  * origines / redirections et secrets de clients lus dans l'environnement du conteneur Keycloak
    (substitution ${VARIABLE} faite par Keycloak à l'import) : LEGALFLOW_FRONTEND_URL, KC_SECRET_<CLIENT>.

    python3 infrastructure/keycloak/make_prod_realm.py
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))


def build():
    with open(os.path.join(HERE, "legalflow-realm.json"), encoding="utf-8") as handle:
        realm = json.load(handle)
    # Aucun utilisateur de démonstration : on ne garde que les comptes de service des microservices.
    realm["users"] = [user for user in realm.get("users", []) if user.get("serviceAccountClientId")]
    # E-mails (vérification, invitation) : SMTP réel fourni par l'environnement du conteneur Keycloak.
    realm["smtpServer"] = {"host": "${SMTP_HOST}", "port": "${SMTP_PORT}", "from": "${SMTP_FROM}", "fromDisplayName": "LegalFlow",
                           "auth": "${SMTP_AUTH}", "user": "${SMTP_USER}", "password": "${SMTP_PASSWORD}",
                           "ssl": "${SMTP_SSL}", "starttls": "${SMTP_STARTTLS}"}
    realm["sslRequired"] = "external"
    # L'adresse publique vient de KC_HOSTNAME ; le frontendUrl de développement (localhost) ne doit pas fuir en production.
    realm.get("attributes", {}).pop("frontendUrl", None)
    realm["bruteForceProtected"] = True
    realm["failureFactor"] = 5
    realm["permanentLockout"] = False
    realm["maxFailureWaitSeconds"] = 900
    realm["accessTokenLifespan"] = 900
    for client in realm.get("clients", []):
        client_id = client["clientId"]
        if client_id == "legalflow-frontend":
            client["directAccessGrantsEnabled"] = False
            client["redirectUris"] = ["${LEGALFLOW_FRONTEND_URL}/*"]
            client["webOrigins"] = ["${LEGALFLOW_FRONTEND_URL}"]
        if client.get("secret"):
            client["secret"] = "${KC_SECRET_%s}" % re.sub(r"[^A-Za-z0-9]", "_", client_id).upper()
        if client_id == "legalflow-gateway":
            client["redirectUris"] = ["${LEGALFLOW_API_URL}/*"]
    return realm


def write(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(build(), handle, indent=2, ensure_ascii=False)
        handle.write("\n")


if __name__ == "__main__":
    target = os.path.join(HERE, "prod", "legalflow-realm.json")
    write(target)
    print("OK:", target)
