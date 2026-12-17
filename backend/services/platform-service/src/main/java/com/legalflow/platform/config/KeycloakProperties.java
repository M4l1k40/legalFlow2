package com.legalflow.platform.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Accès à l'API d'administration Keycloak (compte de service legalflow-platform-service). */
@ConfigurationProperties(prefix = "legalflow.keycloak")
public record KeycloakProperties(String baseUrl, String realm, String clientId, String clientSecret) {
}
