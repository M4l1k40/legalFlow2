#!/usr/bin/env python3
"""Génère legalflow-realm.json (démo locale) à partir du realm de développement :
adresses http://app.localhost, HTTPS non exigé. Les secrets restent ceux du realm de développement
(ils doivent correspondre à ceux que k8s-local.ps1 place dans le Secret Kubernetes)."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "..", "keycloak", "legalflow-realm.json")
APP = "http://app.localhost"
AUTH = "http://auth.localhost"

realm = json.load(open(SRC, encoding="utf-8"))
realm["sslRequired"] = "none"
# Adresse de Keycloak telle que vue par le navigateur (sinon le realm de développement impose localhost:8080).
realm.setdefault("attributes", {})["frontendUrl"] = AUTH
for client in realm["clients"]:
    if client["clientId"] == "legalflow-frontend":
        client["redirectUris"] = sorted(set(client.get("redirectUris", []) + [APP + "/*"]))
        client["webOrigins"] = sorted(set(client.get("webOrigins", []) + [APP]))
        attrs = client.setdefault("attributes", {})
        logout = [u for u in attrs.get("post.logout.redirect.uris", "").split("##") if u]
        attrs["post.logout.redirect.uris"] = "##".join(sorted(set(logout + [APP + "/*"])))
out = os.path.join(HERE, "legalflow-realm.json")
with open(out, "w", encoding="utf-8", newline="\n") as handle:
    json.dump(realm, handle, ensure_ascii=False, indent=2)
    handle.write("\n")
print("OK:", out)
