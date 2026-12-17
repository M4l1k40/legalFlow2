package com.legalflow.platform.service;

import com.legalflow.platform.exception.ApiException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Crée la fiche client dans le cabinet (client-service) au nom du membre du cabinet qui accepte la demande : son jeton
 * est relayé tel quel, donc les règles d'accès et d'isolation de client-service s'appliquent normalement.
 */
@Component
public class ClientRecordGateway {

    private final RestClient restClient;

    public ClientRecordGateway(@Qualifier("clientServiceRestClient") RestClient restClient) {
        this.restClient = restClient;
    }

    public UUID createOrFind(String bearerToken, UUID lawFirmId, String firstName, String lastName, String email,
                             String phone, UUID lawyerId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("lawFirmId", lawFirmId.toString());
        body.put("firstName", firstName);
        body.put("lastName", lastName);
        body.put("email", email);
        if (phone != null && !phone.isBlank()) {
            body.put("phone", phone);
        }
        if (lawyerId != null) {
            body.put("lawyerIds", List.of(lawyerId.toString()));
        }
        try {
            Map<String, Object> created = restClient.post()
                    .uri("/clients")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + bearerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
            return UUID.fromString(String.valueOf(created.get("id")));
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 409) {
                return findByEmail(bearerToken, email, exception);
            }
            if (exception.getStatusCode().value() == 403) {
                throw new ApiException(HttpStatus.FORBIDDEN, "You are not allowed to create clients in this firm.", exception);
            }
            throw new ApiException(HttpStatus.BAD_GATEWAY, "The client record could not be created.", exception);
        } catch (RestClientException exception) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Client service is unavailable.", exception);
        }
    }

    /** La fiche existe déjà dans le cabinet (même e-mail) : on la réutilise, l'acceptation reste rejouable. */
    private UUID findByEmail(String bearerToken, String email, RestClientResponseException cause) {
        try {
            List<Map<String, Object>> clients = restClient.get()
                    .uri("/clients")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + bearerToken)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {
                    });
            if (clients != null) {
                for (Map<String, Object> client : clients) {
                    if (email.equalsIgnoreCase(String.valueOf(client.get("email")))) {
                        return UUID.fromString(String.valueOf(client.get("id")));
                    }
                }
            }
        } catch (RestClientException exception) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Client service is unavailable.", exception);
        }
        throw new ApiException(HttpStatus.CONFLICT, "A client with this email already exists in the firm.", cause);
    }
}
