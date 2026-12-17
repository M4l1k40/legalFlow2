#!/usr/bin/env python3
"""Génère docker-compose.prod.yml à partir de docker-compose.yml.

    python3 infrastructure/scripts/generate-prod-compose.py

L'overlay produit :
  * SEC-12 : retire la publication des ports de tous les services internes (bases, RabbitMQ, microservices, Mailpit,
             Prometheus, Grafana). Seuls restent exposés : gateway, keycloak et frontend (à placer derrière un reverse proxy TLS).
  * SEC-13 : remplace chaque secret par une variable OBLIGATOIRE (${VAR:?message}) : le démarrage échoue tant que
             le fichier .env.prod ne définit pas de vrais secrets.
  * Keycloak en mode production (base PostgreSQL dédiée, realm de production, SMTP réel).
Nécessite Docker Compose >= 2.24 (balise !reset).
"""
import os
import re
import subprocess
import sys

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
INFRA = os.path.dirname(HERE)
KEEP_PORTS = {"gateway", "keycloak", "frontend"}
EVENT_SERVICES = ("case-service", "consultation-service", "notification-service", "appointment-service", "billing-service",
                  "judicial-service", "deadline-service")
CLIENT_SECRET_VARS = {  # service -> (variable d'environnement du service, variable du fichier .env.prod)
    "user-service": ("KEYCLOAK_ADMIN_CLIENT_SECRET", "USER_SERVICE_CLIENT_SECRET"),
    "platform-service": ("KEYCLOAK_ADMIN_CLIENT_SECRET", "PLATFORM_SERVICE_CLIENT_SECRET"),
    "notification-service": ("NOTIFICATION_SERVICE_CLIENT_SECRET", "NOTIFICATION_SERVICE_CLIENT_SECRET"),
}


class Reset(list):
    """Liste vide sérialisée avec la balise YAML !reset (supprime la valeur héritée)."""


yaml.add_representer(Reset, lambda dumper, data: dumper.represent_sequence("!reset", []))


def required(var, why=None):
    return "${%s:?%s}" % (var, why or f"definissez {var} dans .env.prod")


def env_of(service):
    env = service.get("environment", {}) or {}
    return dict(item.split("=", 1) for item in env) if isinstance(env, list) else dict(env)


def main():
    subprocess.run([sys.executable, os.path.join(INFRA, "keycloak", "make_prod_realm.py")], check=True)
    with open(os.path.join(INFRA, "docker-compose.yml")) as handle:
        services = yaml.safe_load(handle)["services"]

    out = {}
    for name, svc in services.items():
        overlay = {}
        if svc.get("ports") and name not in KEEP_PORTS:
            overlay["ports"] = Reset()
        env = env_of(svc)
        base = "client" if name == "postgres" else name.replace("-service", "").replace("-db", "")
        new_env = {}
        for key in env:
            if key in ("SPRING_DATASOURCE_PASSWORD", "POSTGRES_PASSWORD"):
                new_env[key] = required(f"{base.upper()}_DB_PASSWORD")
            elif key == "RABBITMQ_DEFAULT_PASS":
                new_env[key] = required("RABBITMQ_DEFAULT_PASS")
            elif key in ("MAIL_HOST", "MAIL_PORT", "MAIL_FROM") and name in ("platform-service", "notification-service"):
                new_env[key] = required(key)
            elif key == "GF_SECURITY_ADMIN_PASSWORD":
                new_env[key] = required("GRAFANA_ADMIN_PASSWORD")
            elif key == "CORS_ALLOWED_ORIGINS":
                new_env[key] = required("LEGALFLOW_FRONTEND_URL")
            elif key == "FRONTEND_URL":
                new_env[key] = required("LEGALFLOW_FRONTEND_URL")
        if name in CLIENT_SECRET_VARS:
            service_var, env_var = CLIENT_SECRET_VARS[name]
            new_env[service_var] = required(env_var)
        if name in ("notification-service",):
            new_env["MAIL_USERNAME"] = "${MAIL_USERNAME:-}"
            new_env["MAIL_PASSWORD"] = "${MAIL_PASSWORD:-}"
        if name == "platform-service":
            new_env["MAIL_USERNAME"] = "${MAIL_USERNAME:-}"
            new_env["MAIL_PASSWORD"] = "${MAIL_PASSWORD:-}"
            new_env["MAIL_SMTP_AUTH"] = "${SMTP_AUTH:-false}"
            new_env["MAIL_SMTP_STARTTLS"] = "${SMTP_STARTTLS:-false}"
        if name in EVENT_SERVICES:
            new_env["RABBITMQ_DEFAULT_PASS"] = required("RABBITMQ_DEFAULT_PASS")
        if name == "frontend":
            overlay["build"] = {"context": "../frontend", "dockerfile": "Dockerfile", "args": {
                "VITE_API_URL": required("VITE_API_URL"), "VITE_KEYCLOAK_URL": required("VITE_KEYCLOAK_URL"),
                "VITE_KEYCLOAK_REALM": "legalflow", "VITE_KEYCLOAK_CLIENT_ID": "legalflow-frontend"}}
        if name == "keycloak":
            # Mode production : vraie base PostgreSQL, hostname public, TLS terminé par le reverse proxy.
            new_env = {
                "KC_DB": "postgres", "KC_DB_URL": "jdbc:postgresql://keycloak-db:5432/keycloak", "KC_DB_USERNAME": "keycloak",
                "KC_DB_PASSWORD": required("KEYCLOAK_DB_PASSWORD"),
                "KC_HOSTNAME": required("KEYCLOAK_PUBLIC_URL", "definissez KEYCLOAK_PUBLIC_URL (https://auth.exemple.com) dans .env.prod"),
                "KC_HTTP_ENABLED": "true", "KC_PROXY_HEADERS": "xforwarded", "KC_HEALTH_ENABLED": "true",
                "KEYCLOAK_ADMIN": required("KEYCLOAK_ADMIN_USER"), "KEYCLOAK_ADMIN_PASSWORD": required("KEYCLOAK_ADMIN_PASSWORD"),
                "LEGALFLOW_FRONTEND_URL": required("LEGALFLOW_FRONTEND_URL"), "LEGALFLOW_API_URL": required("LEGALFLOW_API_URL"),
                "KC_SECRET_LEGALFLOW_GATEWAY": required("KC_SECRET_LEGALFLOW_GATEWAY"),
                "KC_SECRET_LEGALFLOW_USER_SERVICE": required("USER_SERVICE_CLIENT_SECRET"),
                "KC_SECRET_LEGALFLOW_PLATFORM_SERVICE": required("PLATFORM_SERVICE_CLIENT_SECRET"),
                "KC_SECRET_LEGALFLOW_NOTIFICATION_SERVICE": required("NOTIFICATION_SERVICE_CLIENT_SECRET"),
                "SMTP_HOST": required("MAIL_HOST"), "SMTP_PORT": required("MAIL_PORT"), "SMTP_FROM": required("MAIL_FROM"),
                "SMTP_AUTH": "${SMTP_AUTH:-false}", "SMTP_USER": "${MAIL_USERNAME:-}", "SMTP_PASSWORD": "${MAIL_PASSWORD:-}",
                "SMTP_SSL": "${SMTP_SSL:-false}", "SMTP_STARTTLS": "${SMTP_STARTTLS:-false}",
            }
            overlay["command"] = ["start", "--import-realm"]
            overlay["depends_on"] = {"keycloak-db": {"condition": "service_healthy"}}
            overlay["volumes"] = ["legalflow_keycloak_data:/opt/keycloak/data",
                                  "./keycloak/prod/legalflow-realm.json:/opt/keycloak/data/import/legalflow-realm.json:ro"]
        if new_env:
            overlay["environment"] = new_env
        if overlay:
            out[name] = overlay

    out["keycloak-db"] = {
        "image": "postgres:17-alpine", "container_name": "legalflow-keycloak-db",
        "environment": {"POSTGRES_DB": "keycloak", "POSTGRES_USER": "keycloak", "POSTGRES_PASSWORD": required("KEYCLOAK_DB_PASSWORD")},
        "volumes": ["legalflow_keycloak_db_data:/var/lib/postgresql/data"],
        "healthcheck": {"test": ["CMD-SHELL", "pg_isready -U keycloak -d keycloak"], "interval": "10s", "timeout": "5s", "retries": 10},
        "restart": "unless-stopped",
    }
    path = os.path.join(INFRA, "docker-compose.prod.yml")
    with open(path, "w") as handle:
        handle.write(
            "# GÉNÉRÉ par infrastructure/scripts/generate-prod-compose.py — ne pas modifier à la main.\n"
            "# Production : ports internes non publiés (SEC-12), secrets obligatoires (SEC-13). Compose >= 2.24.\n"
            "#   docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file ../.env.prod up -d --build\n")
        yaml.dump({"services": out, "volumes": {"legalflow_keycloak_db_data": None}}, handle, sort_keys=False,
                  default_flow_style=False, width=10000)
    print("OK:", path, "-", len(out), "services")


if __name__ == "__main__":
    main()
