package com.legalflow.platform.service;

import com.legalflow.platform.config.PlatformProperties;
import com.legalflow.platform.dto.ClientRegistrationRequest;
import com.legalflow.platform.dto.RegistrationResult;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.keycloak.KeycloakAdminClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Inscription d'un client sans cabinet : le compte est créé dans Keycloak avec le rôle PLATFORM_CLIENT et l'action
 * obligatoire VERIFY_EMAIL. Tant que le lien reçu par e-mail n'a pas été ouvert, Keycloak refuse la connexion.
 */
@Service
public class ClientRegistrationService {

    public static final String ROLE_PLATFORM_CLIENT = "PLATFORM_CLIENT";

    private final KeycloakAdminClient keycloak;
    private final PlatformProperties properties;

    public ClientRegistrationService(KeycloakAdminClient keycloak, PlatformProperties properties) {
        this.keycloak = keycloak;
        this.properties = properties;
    }

    public RegistrationResult register(ClientRegistrationRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (keycloak.findUserIdByEmail(email).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "This email address is already registered.");
        }
        String userId = keycloak.createUser(new KeycloakAdminClient.UserDraft(email, request.firstName().trim(),
                request.lastName().trim(), request.phone().trim(), request.password(), Map.of(), List.of("VERIFY_EMAIL")));
        try {
            keycloak.addRealmRole(userId, ROLE_PLATFORM_CLIENT);
            keycloak.sendVerifyEmail(userId, properties.getFrontendClientId(), properties.verifiedRedirectUri());
        } catch (RuntimeException exception) {
            // Pas de compte à moitié créé : l'utilisateur pourra recommencer avec la même adresse.
            keycloak.deleteUserQuietly(userId);
            throw exception;
        }
        return new RegistrationResult("VERIFICATION_EMAIL_SENT", true);
    }
}
