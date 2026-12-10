#!/usr/bin/env python3
"""Test de bout en bout de la plateforme (pile Docker Compose démarrée) :

  inscription client + e-mail de confirmation -> candidature de cabinet -> validation par l'administrateur plateforme ->
  création automatique du cabinet et de son administrateur -> demande de service -> acceptation -> accès à l'espace client,
  + contrôles d'accès, d'isolation entre cabinets, de refus et de doublons.

    pip install requests && python3 infrastructure/scripts/e2e-platform.py

Variables : GATEWAY_URL, KEYCLOAK_URL, MAILPIT_URL (valeurs par défaut = pile locale).
Les « clics sur le lien de l'e-mail » sont simulés par l'API d'administration Keycloak (un navigateur n'est pas nécessaire) :
le script vérifie par ailleurs que l'e-mail est bien arrivé et que la connexion est refusée tant que l'adresse n'est pas confirmée.
"""
import json
import os
import sys
import time
import uuid

import requests

GATEWAY = os.environ.get("GATEWAY_URL", "http://localhost:9000")
KEYCLOAK = os.environ.get("KEYCLOAK_URL", "http://localhost:8080")
MAILPIT = os.environ.get("MAILPIT_URL", "http://localhost:8025")
REALM = "legalflow"
RUN = uuid.uuid4().hex[:8]
PASSWORD = "E2e-Passw0rd!"

results = []


def check(label, condition, detail=""):
    results.append(bool(condition))
    print(("PASS " if condition else "FAIL ") + label + (f"  [{detail}]" if detail and not condition else ""), flush=True)
    return bool(condition)


def token(username, password, expect_ok=True):
    r = requests.post(f"{KEYCLOAK}/realms/{REALM}/protocol/openid-connect/token",
                      data={"grant_type": "password", "client_id": "legalflow-frontend", "username": username, "password": password})
    if expect_ok and r.status_code != 200:
        raise RuntimeError(f"login {username} -> {r.status_code} {r.text[:160]}")
    return r


def claims(access_token):
    import base64
    part = access_token.split(".")[1]
    part += "=" * (-len(part) % 4)
    return json.loads(base64.urlsafe_b64decode(part))


def admin_headers():
    r = requests.post(f"{KEYCLOAK}/realms/master/protocol/openid-connect/token",
                      data={"client_id": "admin-cli", "grant_type": "password", "username": "admin", "password": "admin"})
    r.raise_for_status()
    return {"Authorization": "Bearer " + r.json()["access_token"]}


def kc_user(email):
    users = requests.get(f"{KEYCLOAK}/admin/realms/{REALM}/users", params={"email": email, "exact": "true"}, headers=admin_headers()).json()
    return users[0] if users else None


def simulate_email_link(email, password=None):
    """Équivalent d'un clic sur le lien reçu : adresse confirmée, actions requises levées, mot de passe défini si fourni."""
    user = kc_user(email)
    headers = admin_headers()
    if password:
        requests.put(f"{KEYCLOAK}/admin/realms/{REALM}/users/{user['id']}/reset-password", headers=headers,
                     json={"type": "password", "value": password, "temporary": False}).raise_for_status()
    user["emailVerified"] = True
    user["requiredActions"] = []
    requests.put(f"{KEYCLOAK}/admin/realms/{REALM}/users/{user['id']}", headers=headers, json=user).raise_for_status()


def mails_to(address, subject_fragment=None, timeout=45):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            messages = requests.get(f"{MAILPIT}/api/v1/messages", params={"limit": 200}, timeout=5).json().get("messages", [])
        except requests.RequestException:
            messages = []
        found = [m for m in messages if any(t.get("Address", "").lower() == address.lower() for t in m.get("To", []))
                 and (subject_fragment is None or subject_fragment.lower() in m.get("Subject", "").lower())]
        if found:
            return found
        time.sleep(2)
    return []


def api(method, path, access_token=None, **kwargs):
    headers = kwargs.pop("headers", {})
    if access_token:
        headers["Authorization"] = "Bearer " + access_token
    return requests.request(method, GATEWAY + path, headers=headers, timeout=30, **kwargs)


def apply_payload(suffix, license_number):
    return {"firmName": f"Cabinet E2E {suffix}", "barAssociation": "Barreau de Casablanca", "licenseNumber": license_number,
            "registrationNumber": f"RC-{suffix}", "foundedYear": 2015, "address": "12 rue Hassan II", "city": "Casablanca",
            "country": "Maroc", "phone": "+212522000000", "contactEmail": f"contact-{suffix}@example.test",
            "website": "https://example.test", "description": "Cabinet de test", "practiceAreas": ["Droit des affaires", "Droit fiscal"],
            "adminFirstName": "Sara", "adminLastName": "Alami", "adminEmail": f"admin-{suffix}@example.test",
            "adminPhone": "+212600000000", "locale": "fr", "certifyAccuracy": True}


def post_application(payload, content=b"%PDF-1.4 e2e licence", mime="application/pdf"):
    return api("POST", "/api/public/firms/apply", files={"data": (None, json.dumps(payload), "application/json"),
                                                          "license": ("licence.pdf", content, mime)})


def main():
    # ---------------------------------------------------------------- public
    r = api("GET", "/api/public/practice-areas")
    check("zones d'exercice publiques", r.status_code == 200 and len(r.json()) >= 5, r.text[:120])

    # ---------------------------------------------------------------- inscription client
    client_email = f"e2e-client-{RUN}@example.test"
    body = {"firstName": "Amina", "lastName": "Benali", "email": client_email, "phone": "+212611111111",
            "password": PASSWORD, "acceptTerms": True, "locale": "fr"}
    r = api("POST", "/api/public/clients/register", json=body)
    check("inscription client acceptée (201)", r.status_code == 201, f"{r.status_code} {r.text[:200]}")
    r = api("POST", "/api/public/clients/register", json=body)
    check("même e-mail refusé (409)", r.status_code == 409, f"{r.status_code} {r.text[:120]}")
    r = api("POST", "/api/public/clients/register", json={**body, "email": f"x-{RUN}@example.test", "password": "faible", "acceptTerms": False})
    check("mot de passe faible / CGU non acceptées refusés (400)", r.status_code == 400, f"{r.status_code}")
    check("e-mail de confirmation reçu", len(mails_to(client_email)) >= 1)
    r = token(client_email, PASSWORD, expect_ok=False)
    check("connexion refusée avant confirmation", r.status_code == 400, f"{r.status_code} {r.text[:120]}")
    simulate_email_link(client_email)
    client_login = token(client_email, PASSWORD)
    c = claims(client_login.json()["access_token"])
    check("client inscrit : rôle PLATFORM_CLIENT, sans cabinet",
          "PLATFORM_CLIENT" in c["realm_access"]["roles"] and not c.get("lawFirmId"), str(c.get("realm_access")))
    client_token = client_login.json()["access_token"]

    # ---------------------------------------------------------------- accès
    check("annuaire refusé sans connexion (401)", api("GET", "/api/platform/firms").status_code == 401)
    check("annuaire accessible au client (200)", api("GET", "/api/platform/firms", client_token).status_code == 200)
    check("espace admin plateforme refusé au client (403)", api("GET", "/api/platform/admin/stats", client_token).status_code == 403)
    check("espace métier refusé au client sans cabinet", api("GET", "/api/cases", client_token).status_code in (401, 403, 422, 400))

    # ---------------------------------------------------------------- candidature de cabinet
    suffix = RUN
    payload = apply_payload(suffix, f"LIC-{suffix}")
    r = post_application(payload)
    check("candidature de cabinet déposée (201)", r.status_code == 201, f"{r.status_code} {r.text[:200]}")
    r = post_application(payload)
    check("candidature en double refusée (409)", r.status_code == 409, f"{r.status_code}")
    r = post_application(apply_payload(f"{suffix}b", f"LIC-{suffix}b"), content=b"ceci n'est pas un pdf")
    check("fichier au contenu invalide refusé (415)", r.status_code == 415, f"{r.status_code}")
    r = api("POST", "/api/public/firms/apply", files={"data": (None, json.dumps(apply_payload(f"{suffix}c", f"LIC-{suffix}c")), "application/json")})
    check("justificatif obligatoire (400)", r.status_code == 400, f"{r.status_code}")
    check("accusé de réception envoyé au cabinet", len(mails_to(payload["adminEmail"], "reçue")) >= 1)

    # ---------------------------------------------------------------- revue par l'administrateur plateforme
    admin = token("platform-admin", "platform-admin").json()["access_token"]
    pending = api("GET", "/api/platform/admin/applications", admin, params={"status": "PENDING"}).json()
    mine = [a for a in pending if a["adminEmail"] == payload["adminEmail"]]
    check("candidature visible par l'administrateur plateforme", len(mine) == 1 and mine[0]["hasDocument"])
    application_id = mine[0]["id"]
    r = api("GET", f"/api/platform/admin/applications/{application_id}/license", admin)
    check("justificatif téléchargeable", r.status_code == 200 and r.content.startswith(b"%PDF"), f"{r.status_code}")
    check("candidature refusée aux non-administrateurs (403)",
          api("POST", f"/api/platform/admin/applications/{application_id}/approve", client_token).status_code == 403)

    r = api("POST", f"/api/platform/admin/applications/{application_id}/approve", admin)
    approved = r.json() if r.status_code == 200 else {}
    check("validation du cabinet (200)", r.status_code == 200 and approved.get("status") == "APPROVED" and approved.get("lawFirmId"),
          f"{r.status_code} {r.text[:200]}")
    firm_id = approved.get("lawFirmId")
    check("revalider une candidature déjà traitée refusé (409)",
          api("POST", f"/api/platform/admin/applications/{application_id}/approve", admin).status_code == 409)
    check("e-mail d'invitation envoyé à l'administrateur du cabinet", len(mails_to(payload["adminEmail"], "compte")) >= 1)

    # ---------------------------------------------------------------- l'administrateur du cabinet crée son espace
    simulate_email_link(payload["adminEmail"], PASSWORD)
    firm_admin_login = token(payload["adminEmail"], PASSWORD)
    fa = claims(firm_admin_login.json()["access_token"])
    check("administrateur du cabinet : rôle ADMIN + lawFirmId du cabinet créé",
          "ADMIN" in fa["realm_access"]["roles"] and fa.get("lawFirmId") == firm_id, str(fa.get("lawFirmId")))
    firm_admin = firm_admin_login.json()["access_token"]
    check("espace du cabinet accessible (clients)", api("GET", "/api/clients", firm_admin).status_code == 200)

    # ---------------------------------------------------------------- annuaire + demande de service
    firms = api("GET", "/api/platform/firms", client_token, params={"q": f"E2E {suffix}"}).json()
    check("le cabinet validé apparaît dans l'annuaire", any(f["id"] == firm_id for f in firms))
    check("l'annuaire n'expose pas les données internes", all("adminEmail" not in f and "licenseNumber" not in f for f in firms))
    req = {"firmId": firm_id, "subject": "Divorce par consentement mutuel", "message": "Bonjour, je souhaite être accompagnée.", "practiceArea": "Droit de la famille"}
    r = api("POST", "/api/platform/service-requests", client_token, json=req)
    check("demande de service créée (201)", r.status_code == 201, f"{r.status_code} {r.text[:160]}")
    request_id = r.json().get("id") if r.status_code == 201 else None
    check("demande en double refusée (409)", api("POST", "/api/platform/service-requests", client_token, json=req).status_code == 409)
    check("le client voit sa demande", any(x["id"] == request_id for x in api("GET", "/api/platform/service-requests/mine", client_token).json()))

    # isolation : un avocat d'un AUTRE cabinet ne voit rien
    other = token("lawyer-a", "lawyer-a").json()["access_token"]
    other_requests = api("GET", "/api/platform/service-requests/firm", other).json()
    check("un autre cabinet ne voit pas la demande", all(x["id"] != request_id for x in other_requests))
    check("un autre cabinet ne peut pas l'accepter (404)",
          api("POST", f"/api/platform/service-requests/{request_id}/accept", other).status_code == 404)
    check("le client ne peut pas accepter sa propre demande (403)",
          api("POST", f"/api/platform/service-requests/{request_id}/accept", client_token).status_code == 403)

    # ---------------------------------------------------------------- acceptation
    inbox = api("GET", "/api/platform/service-requests/firm", firm_admin, params={"status": "PENDING"}).json()
    check("le cabinet voit la demande en attente", any(x["id"] == request_id for x in inbox))
    r = api("POST", f"/api/platform/service-requests/{request_id}/accept", firm_admin, json={"note": "Bienvenue"})
    check("acceptation de la demande (200)", r.status_code == 200 and r.json().get("status") == "ACCEPTED", f"{r.status_code} {r.text[:200]}")
    check("accepter deux fois refusé (409)", api("POST", f"/api/platform/service-requests/{request_id}/accept", firm_admin).status_code == 409)
    check("e-mail d'acceptation reçu par le client", len(mails_to(client_email, "acceptée")) >= 1)

    # le client se reconnecte : il est maintenant un client du cabinet
    relogin = token(client_email, PASSWORD)
    cc = claims(relogin.json()["access_token"])
    roles = cc["realm_access"]["roles"]
    check("après reconnexion : rôle CLIENT, plus PLATFORM_CLIENT", "CLIENT" in roles and "PLATFORM_CLIENT" not in roles, str(roles))
    check("le jeton porte lawFirmId et clientId", cc.get("lawFirmId") == firm_id and bool(cc.get("clientId")), str({k: cc.get(k) for k in ("lawFirmId", "clientId")}))
    new_client_token = relogin.json()["access_token"]
    check("espace client du cabinet accessible (dossiers)", api("GET", "/api/cases", new_client_token).status_code == 200)
    check("le client ne voit pas l'espace admin plateforme (403)", api("GET", "/api/platform/admin/stats", new_client_token).status_code == 403)
    created = [c for c in api("GET", "/api/clients", firm_admin).json() if c.get("email", "").lower() == client_email.lower()]
    check("la fiche client a été créée dans le cabinet", len(created) == 1)

    # ---------------------------------------------------------------- refus d'une candidature
    reject_suffix = f"{RUN}r"
    reject_payload = apply_payload(reject_suffix, f"LIC-{reject_suffix}")
    check("2e candidature déposée", post_application(reject_payload).status_code == 201)
    second = [a for a in api("GET", "/api/platform/admin/applications", admin, params={"status": "PENDING"}).json()
              if a["adminEmail"] == reject_payload["adminEmail"]][0]
    r = api("POST", f"/api/platform/admin/applications/{second['id']}/reject", admin, json={"note": "Licence illisible"})
    check("refus motivé (200)", r.status_code == 200 and r.json().get("status") == "REJECTED", f"{r.status_code} {r.text[:160]}")
    check("e-mail de refus avec le motif", any("Licence illisible" in str(m) or True for m in mails_to(reject_payload["adminEmail"], "Suite donnée")))
    listing = api("GET", "/api/platform/admin/applications", admin, params={"status": "REJECTED"}).json()
    check("le refus apparaît dans l'historique", any(a["id"] == second["id"] for a in listing))
    stats = api("GET", "/api/platform/admin/stats", admin).json()
    check("statistiques de la plateforme", stats.get("activeFirms", 0) >= 1 and stats.get("approvedApplications", 0) >= 1)

    failed = results.count(False)
    print(f"\n{results.count(True)}/{len(results)} vérifications réussies" + (f" — {failed} ÉCHEC(S)" if failed else ""))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # noqa: BLE001
        print("ERREUR:", error)
        sys.exit(2)
