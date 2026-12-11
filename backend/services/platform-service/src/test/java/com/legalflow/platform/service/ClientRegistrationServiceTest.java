package com.legalflow.platform.service;

import com.legalflow.platform.config.PlatformProperties;
import com.legalflow.platform.dto.ClientRegistrationRequest;
import com.legalflow.platform.dto.RegistrationResult;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.keycloak.KeycloakAdminClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ClientRegistrationServiceTest {

    private KeycloakAdminClient keycloak;
    private ClientRegistrationService service;

    private static ClientRegistrationRequest request(String email) {
        return new ClientRegistrationRequest("Amina", "Benali", email, "+212611111111", "Passw0rd!x", true, "fr");
    }

    @BeforeEach
    void setUp() {
        keycloak = mock(KeycloakAdminClient.class);
        service = new ClientRegistrationService(keycloak, new PlatformProperties());
    }

    @Test
    void createsAnUnverifiedPlatformClientAndSendsTheConfirmationEmail() {
        when(keycloak.findUserIdByEmail("amina@example.test")).thenReturn(Optional.empty());
        when(keycloak.createUser(any())).thenReturn("user-1");

        RegistrationResult result = service.register(request("  Amina@Example.test "));

        assertEquals("VERIFICATION_EMAIL_SENT", result.status());
        ArgumentCaptor<KeycloakAdminClient.UserDraft> draft = ArgumentCaptor.forClass(KeycloakAdminClient.UserDraft.class);
        verify(keycloak).createUser(draft.capture());
        assertEquals("amina@example.test", draft.getValue().email());
        assertTrue(draft.getValue().requiredActions().contains("VERIFY_EMAIL"));
        verify(keycloak).addRealmRole("user-1", "PLATFORM_CLIENT");
        verify(keycloak).sendVerifyEmail("user-1", "legalflow-frontend", "http://localhost:5173/verified");
    }

    @Test
    void refusesAnEmailThatIsAlreadyRegistered() {
        when(keycloak.findUserIdByEmail("amina@example.test")).thenReturn(Optional.of("existing"));

        ApiException error = assertThrows(ApiException.class, () -> service.register(request("amina@example.test")));

        assertEquals(409, error.getStatus().value());
        verify(keycloak, never()).createUser(any());
    }

    @Test
    void removesTheAccountWhenTheEmailCannotBeSent() {
        when(keycloak.findUserIdByEmail(anyString())).thenReturn(Optional.empty());
        when(keycloak.createUser(any())).thenReturn("user-1");
        doThrow(new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY, "smtp down"))
                .when(keycloak).sendVerifyEmail(anyString(), anyString(), anyString());

        assertThrows(ApiException.class, () -> service.register(request("amina@example.test")));

        verify(keycloak).deleteUserQuietly("user-1");
    }
}
