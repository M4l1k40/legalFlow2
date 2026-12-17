package com.legalflow.platform.keycloak;

import com.legalflow.platform.config.KeycloakProperties;
import com.legalflow.platform.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Opérations d'administration Keycloak nécessaires à la plateforme : création des comptes (clients inscrits, administrateur
 * d'un cabinet validé), rôles, attributs {@code lawFirmId} / {@code clientId} et e-mails de vérification.
 */
@Component
public class KeycloakAdminClient {

    private static final Logger log = LoggerFactory.getLogger(KeycloakAdminClient.class);

    private static final String USERS = "/admin/realms/{realm}/users";

    /** Compte à créer. {@code password} est facultatif (un compte invité définit son mot de passe via l'e-mail). */
    public record UserDraft(String email, String firstName, String lastName, String phone, String password,
                            Map<String, String> attributes, List<String> requiredActions) {
    }

    private final RestClient restClient;
    private final KeycloakProperties properties;
    private String token;
    private Instant tokenExpiry = Instant.EPOCH;

    public KeycloakAdminClient(@Qualifier("keycloakRestClient") RestClient restClient, KeycloakProperties properties) {
        this.restClient = restClient;
        this.properties = properties;
    }

    private synchronized String accessToken() {
        if (token != null && Instant.now().isBefore(tokenExpiry)) {
            return token;
        }
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", properties.clientId());
        form.add("client_secret", properties.clientSecret());
        try {
            Map<?, ?> response = restClient.post()
                    .uri("/realms/{realm}/protocol/openid-connect/token", properties.realm())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(Map.class);
            token = String.valueOf(response.get("access_token"));
            int lifetime = ((Number) response.get("expires_in")).intValue();
            tokenExpiry = Instant.now().plusSeconds(Math.max(lifetime - 30, 5));
            return token;
        } catch (RestClientResponseException exception) {
            // Cause réelle dans les journaux (jamais le secret) : 401 = secret du realm différent de celui du service.
            log.error("Keycloak token request refused for client '{}' (HTTP {}). Le secret du compte de service ne "
                            + "correspond pas au realm : relancez la pile (le conteneur keycloak-sync resynchronise "
                            + "les secrets) ou faites start.ps1 -Reset.",
                    properties.clientId(), exception.getStatusCode().value());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Identity provider is unavailable.", exception);
        } catch (RestClientException exception) {
            log.error("Keycloak unreachable at {} ({}). Le conteneur keycloak est-il démarré et sain ?",
                    properties.baseUrl(), exception.getClass().getSimpleName());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Identity provider is unavailable.", exception);
        }
    }

    private String bearer() {
        return "Bearer " + accessToken();
    }

    private ApiException failure(String action, RestClientException exception) {
        if (exception instanceof RestClientResponseException response && response.getStatusCode().value() == 409) {
            return new ApiException(HttpStatus.CONFLICT, "This email address is already registered.", exception);
        }
        return new ApiException(HttpStatus.BAD_GATEWAY, "Identity provider error while trying to " + action + ".", exception);
    }

    public Optional<String> findUserIdByEmail(String email) {
        try {
            List<Map<String, Object>> users = restClient.get()
                    .uri(USERS + "?email={email}&exact=true", properties.realm(), email)
                    .header("Authorization", bearer())
                    .retrieve()
                    .body(new org.springframework.core.ParameterizedTypeReference<List<Map<String, Object>>>() {
                    });
            if (users == null || users.isEmpty()) {
                return Optional.empty();
            }
            return Optional.of(String.valueOf(users.get(0).get("id")));
        } catch (RestClientException exception) {
            throw failure("look up the account", exception);
        }
    }

    /** Crée le compte et renvoie son identifiant Keycloak. */
    public String createUser(UserDraft draft) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("username", draft.email());
        body.put("email", draft.email());
        body.put("firstName", draft.firstName());
        body.put("lastName", draft.lastName());
        body.put("enabled", true);
        body.put("emailVerified", false);
        Map<String, List<String>> attributes = new LinkedHashMap<>();
        if (draft.phone() != null && !draft.phone().isBlank()) {
            attributes.put("phone", List.of(draft.phone()));
        }
        if (draft.attributes() != null) {
            draft.attributes().forEach((key, value) -> attributes.put(key, List.of(value)));
        }
        body.put("attributes", attributes);
        if (draft.requiredActions() != null && !draft.requiredActions().isEmpty()) {
            body.put("requiredActions", draft.requiredActions());
        }
        if (draft.password() != null) {
            body.put("credentials", List.of(Map.of("type", "password", "value", draft.password(), "temporary", false)));
        }
        try {
            URI location = restClient.post()
                    .uri(USERS, properties.realm())
                    .header("Authorization", bearer())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity()
                    .getHeaders()
                    .getLocation();
            if (location == null) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Identity provider did not return the new account.");
            }
            String path = location.getPath();
            return path.substring(path.lastIndexOf('/') + 1);
        } catch (RestClientException exception) {
            throw failure("create the account", exception);
        }
    }

    public void addRealmRole(String userId, String roleName) {
        changeRealmRole(HttpMethod.POST, userId, roleName);
    }

    public void removeRealmRole(String userId, String roleName) {
        changeRealmRole(HttpMethod.DELETE, userId, roleName);
    }

    private void changeRealmRole(HttpMethod method, String userId, String roleName) {
        try {
            Map<String, Object> role = restClient.get()
                    .uri("/admin/realms/{realm}/roles/{role}", properties.realm(), roleName)
                    .header("Authorization", bearer())
                    .retrieve()
                    .body(new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {
                    });
            restClient.method(method)
                    .uri(USERS + "/{id}/role-mappings/realm", properties.realm(), userId)
                    .header("Authorization", bearer())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(role))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            throw failure("change the role " + roleName, exception);
        }
    }

    /** Ajoute / remplace des attributs (lawFirmId, clientId…) en conservant tout le reste du compte. */
    public void mergeAttributes(String userId, Map<String, String> changes) {
        try {
            Map<String, Object> user = getUser(userId);
            Map<String, Object> attributes = new LinkedHashMap<>();
            Object existing = user.get("attributes");
            if (existing instanceof Map<?, ?> map) {
                map.forEach((key, value) -> attributes.put(String.valueOf(key), value));
            }
            changes.forEach((key, value) -> attributes.put(key, List.of(value)));
            user.put("attributes", attributes);
            restClient.put()
                    .uri(USERS + "/{id}", properties.realm(), userId)
                    .header("Authorization", bearer())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(user)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            throw failure("update the account", exception);
        }
    }

    /** Premier attribut de ce nom, ou {@code null}. Ne lève jamais : sert à enrichir un affichage. */
    public String readAttribute(String userId, String name) {
        try {
            Object attributes = getUser(userId).get("attributes");
            if (attributes instanceof Map<?, ?> map && map.get(name) instanceof List<?> values && !values.isEmpty()) {
                return String.valueOf(values.get(0));
            }
        } catch (RuntimeException exception) {
            // information facultative
        }
        return null;
    }

    private Map<String, Object> getUser(String userId) {
        Map<String, Object> user = restClient.get()
                .uri(USERS + "/{id}", properties.realm(), userId)
                .header("Authorization", bearer())
                .retrieve()
                .body(new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {
                });
        return user == null ? new LinkedHashMap<>() : new LinkedHashMap<>(user);
    }

    /** E-mail « confirmez votre adresse » (action VERIFY_EMAIL). */
    public void sendVerifyEmail(String userId, String clientId, String redirectUri) {
        try {
            restClient.put()
                    .uri(USERS + "/{id}/send-verify-email?client_id={clientId}&redirect_uri={redirectUri}&lifespan={lifespan}",
                            properties.realm(), userId, clientId, redirectUri, 86400)
                    .header("Authorization", bearer())
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            throw failure("send the verification email", exception);
        }
    }

    /** E-mail d'actions (définir le mot de passe, confirmer l'adresse…) pour un compte invité. */
    public void sendActionsEmail(String userId, List<String> actions, String clientId, String redirectUri, int lifespanSeconds) {
        try {
            restClient.put()
                    .uri(USERS + "/{id}/execute-actions-email?client_id={clientId}&redirect_uri={redirectUri}&lifespan={lifespan}",
                            properties.realm(), userId, clientId, redirectUri, lifespanSeconds)
                    .header("Authorization", bearer())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new ArrayList<>(actions))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            throw failure("send the invitation email", exception);
        }
    }

    /** Suppression de compensation : n'échoue jamais (on ne masque pas l'erreur d'origine). */
    public void deleteUserQuietly(String userId) {
        try {
            restClient.delete()
                    .uri(USERS + "/{id}", properties.realm(), userId)
                    .header("Authorization", bearer())
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException exception) {
            // compensation au mieux
        }
    }
}
