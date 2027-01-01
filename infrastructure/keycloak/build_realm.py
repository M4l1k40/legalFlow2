#!/usr/bin/env python3
"""Complète legalflow-realm.json (realm de développement) pour que Keycloak démarre ENTIÈREMENT configuré.

Remplace les scripts PowerShell configure-keycloak-*.ps1 : rôles, comptes de service, SMTP (Mailpit), actions requises,
claims lawFirmId / clientId, profil utilisateur, langues FR/AR et comptes de démonstration sont importés au démarrage.
Idempotent : on peut le relancer sans risque.

    python3 infrastructure/keycloak/build_realm.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "legalflow-realm.json")
FIRM_A = "11111111-1111-1111-1111-111111111111"

DEV_SECRETS = {
    "legalflow-user-service": "dev-only-user-service-secret",
    "legalflow-notification-service": "dev-only-notification-service-secret",
    "legalflow-platform-service": "dev-only-platform-service-secret",
}


def attribute_mapper(attribute):
    return {
        "name": attribute, "protocol": "openid-connect", "protocolMapper": "oidc-usermodel-attribute-mapper",
        "consentRequired": False,
        "config": {"user.attribute": attribute, "jsonType.label": "String", "aggregate.attrs": "false",
                   "id.token.claim": "false", "access.token.claim": "true", "userinfo.token.claim": "true",
                   "multivalued": "false", "claim.name": attribute},
    }


def service_client(client_id, name, secret):
    return {
        "clientId": client_id, "name": name, "enabled": True, "publicClient": False, "secret": secret,
        "serviceAccountsEnabled": True, "standardFlowEnabled": False, "directAccessGrantsEnabled": False,
        "implicitFlowEnabled": False, "protocol": "openid-connect",
    }


def service_account_user(client_id, realm_roles=None, realm_management=None):
    user = {"username": f"service-account-{client_id}", "enabled": True, "serviceAccountClientId": client_id,
            "realmRoles": realm_roles or []}
    if realm_management:
        user["clientRoles"] = {"realm-management": realm_management}
    return user


def person(username, first, last, roles, firm=None, password=None):
    user = {"username": username, "enabled": True, "email": f"{username}@dev-only.legalflow.local", "firstName": first,
            "lastName": last, "emailVerified": True,
            "credentials": [{"type": "password", "value": password or username, "temporary": False}],
            "realmRoles": roles}
    if firm:
        user["attributes"] = {"lawFirmId": [firm]}
    return user


def user_profile():
    perms_user = {"view": ["admin", "user"], "edit": ["admin", "user"]}
    perms_admin = {"view": ["admin"], "edit": ["admin"]}
    name_validations = {"length": {"max": 255}, "person-name-prohibited-characters": {}}
    config = {
        "attributes": [
            {"name": "username", "displayName": "${username}", "validations": {"length": {"min": 3, "max": 255},
             "username-prohibited-characters": {}, "up-username-not-idn-homograph": {}}, "permissions": perms_user, "multivalued": False},
            {"name": "email", "displayName": "${email}", "validations": {"email": {}, "length": {"max": 255}},
             "required": {"roles": ["user"]}, "permissions": perms_user, "multivalued": False},
            {"name": "firstName", "displayName": "${firstName}", "validations": name_validations,
             "required": {"roles": ["user"]}, "permissions": perms_user, "multivalued": False},
            {"name": "lastName", "displayName": "${lastName}", "validations": name_validations,
             "required": {"roles": ["user"]}, "permissions": perms_user, "multivalued": False},
            {"name": "phone", "displayName": "Phone", "validations": {"length": {"max": 32}},
             "permissions": perms_user, "multivalued": False},
            {"name": "lawFirmId", "displayName": "${lawFirmId}", "validations": {}, "annotations": {},
             "permissions": perms_admin, "multivalued": False},
            {"name": "clientId", "displayName": "${clientId}", "validations": {}, "annotations": {},
             "permissions": perms_admin, "multivalued": False},
        ],
        "groups": [{"name": "user-metadata", "displayHeader": "User metadata",
                    "displayDescription": "Attributes, which refer to user metadata"}],
    }
    return json.dumps(config)


def required_actions():
    items = [("CONFIGURE_TOTP", "Configure OTP", 10, True), ("TERMS_AND_CONDITIONS", "Terms and Conditions", 20, False),
             ("UPDATE_PASSWORD", "Update Password", 30, True), ("UPDATE_PROFILE", "Update Profile", 40, True),
             ("VERIFY_EMAIL", "Verify Email", 50, True), ("delete_account", "Delete Account", 60, False),
             ("webauthn-register", "Webauthn Register", 70, True),
             ("webauthn-register-passwordless", "Webauthn Register Passwordless", 80, True),
             ("VERIFY_PROFILE", "Verify Profile", 90, True), ("delete_credential", "Delete Credential", 100, True),
             ("update_user_locale", "Update User Locale", 1000, True)]
    return [{"alias": a, "name": n, "providerId": a, "enabled": e, "defaultAction": False, "priority": p, "config": {}}
            for a, n, p, e in items]


def main():
    with open(PATH, encoding="utf-8") as handle:
        realm = json.load(handle)

    # --- Realm : langues, e-mails, connexion
    realm.update({
        "internationalizationEnabled": True, "supportedLocales": ["fr", "ar", "en"], "defaultLocale": "fr",
        "loginTheme": "legalflow",
        "loginWithEmailAllowed": True, "duplicateEmailsAllowed": False, "verifyEmail": False,
        "smtpServer": {"host": "mailpit", "port": "1025", "from": "no-reply@legalflow.local", "fromDisplayName": "LegalFlow",
                       "auth": "false", "ssl": "false", "starttls": "false"},
        "requiredActions": required_actions(),
    })

    # --- Rôles
    roles = realm["roles"]["realm"]
    have = {r["name"] for r in roles}
    for name, description in (("PLATFORM_ADMIN", "Administrateur de la plateforme : valide les cabinets"),
                              ("PLATFORM_CLIENT", "Client inscrit sans cabinet : parcourt l'annuaire et demande un service"),
                              ("SERVICE_CONTACT_LOOKUP", "Lecture des coordonnées des clients (compte de service du notification-service)")):
        if name not in have:
            roles.append({"name": name, "description": description})

    # --- Clients
    clients = realm["clients"]
    ids = {c["clientId"] for c in clients}
    for client_id, label in (("legalflow-user-service", "LegalFlow user-service (compte de service)"),
                             ("legalflow-notification-service", "LegalFlow notification-service (compte de service)"),
                             ("legalflow-platform-service", "LegalFlow platform-service (compte de service)")):
        if client_id not in ids:
            clients.append(service_client(client_id, label, DEV_SECRETS[client_id]))
    frontend = next(c for c in clients if c["clientId"] == "legalflow-frontend")
    mappers = {m["name"] for m in frontend.get("protocolMappers", [])}
    frontend.setdefault("protocolMappers", [])
    for attribute in ("lawFirmId", "clientId"):
        if attribute not in mappers:
            frontend["protocolMappers"].append(attribute_mapper(attribute))
    frontend.setdefault("attributes", {})["post.logout.redirect.uris"] = "http://localhost:5173/*##http://127.0.0.1:5173/*"

    # --- Utilisateurs : comptes de service + démonstration
    users = realm["users"]
    have_users = {u["username"] for u in users}
    wanted = [
        service_account_user("legalflow-user-service", realm_management=["manage-users", "view-users", "query-users", "view-realm"]),
        service_account_user("legalflow-platform-service", realm_management=["manage-users", "view-users", "query-users", "view-realm"]),
        service_account_user("legalflow-notification-service", realm_roles=["SERVICE_CONTACT_LOOKUP"]),
        person("platform-admin", "DEV ONLY Platform", "Admin", ["PLATFORM_ADMIN"]),
        person("secretary-a", "DEV ONLY Secretary", "A", ["SECRETARY"], FIRM_A),
        person("lawyer-a2", "DEV ONLY Lawyer", "A2", ["LAWYER"], FIRM_A),
    ]
    for user in wanted:
        if user["username"] not in have_users:
            users.append(user)

    # --- Profil utilisateur déclaratif (autorise les attributs lawFirmId / clientId / phone)
    components = realm.setdefault("components", {})
    components["org.keycloak.userprofile.UserProfileProvider"] = [{
        "providerId": "declarative-user-profile", "subComponents": {},
        "config": {"kc.user.profile.config": [user_profile()]},
    }]

    with open(PATH, "w", encoding="utf-8") as handle:
        json.dump(realm, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
    print("OK:", PATH, "-", len(realm["users"]), "utilisateurs,", len(realm["clients"]), "clients")


if __name__ == "__main__":
    main()
