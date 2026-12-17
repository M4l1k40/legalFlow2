package com.legalflow.platform.controller;

import com.legalflow.platform.config.PlatformProperties;
import com.legalflow.platform.dto.PlatformStatsView;
import com.legalflow.platform.dto.RegistrationResult;
import com.legalflow.platform.security.PlatformSecurityConfig;
import com.legalflow.platform.service.ClientRegistrationService;
import com.legalflow.platform.service.FirmApplicationService;
import com.legalflow.platform.service.FirmDirectoryService;
import com.legalflow.platform.service.PlatformStatsService;
import com.legalflow.platform.service.ServiceRequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Qui a le droit d'appeler quoi : routes publiques, annuaire, demandes de service, espace de l'administrateur plateforme. */
@WebMvcTest({PublicController.class, FirmDirectoryController.class, ServiceRequestController.class, PlatformAdminController.class})
@Import(PlatformSecurityConfig.class)
// Le filtre anti-abus (PublicRateLimitFilter) est chargé par @WebMvcTest et a besoin de ces propriétés.
@EnableConfigurationProperties(PlatformProperties.class)
class PlatformSecurityTest {

    @Autowired
    private MockMvc mvc;

    @MockBean private ClientRegistrationService clientRegistration;
    @MockBean private FirmApplicationService firmApplications;
    @MockBean private FirmDirectoryService directory;
    @MockBean private ServiceRequestService serviceRequests;
    @MockBean private PlatformStatsService stats;
    @MockBean private JwtDecoder jwtDecoder;

    private static RequestPostProcessor as(String role) {
        return jwt().jwt(token -> token.subject("kc-user").claim("lawFirmId", "11111111-1111-1111-1111-111111111111"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private static final String REGISTER = "{\"firstName\":\"Amina\",\"lastName\":\"Benali\",\"email\":\"amina@example.test\","
            + "\"phone\":\"+212611111111\",\"password\":\"Passw0rd!x\",\"acceptTerms\":true,\"locale\":\"fr\"}";

    // ---- public

    @Test
    void registrationIsPublic() throws Exception {
        when(clientRegistration.register(any())).thenReturn(new RegistrationResult("VERIFICATION_EMAIL_SENT", true));

        mvc.perform(post("/public/clients/register").contentType(MediaType.APPLICATION_JSON).content(REGISTER))
                .andExpect(status().isCreated());
    }

    @Test
    void registrationValidatesTheBody() throws Exception {
        String weak = REGISTER.replace("Passw0rd!x", "short").replace("\"acceptTerms\":true", "\"acceptTerms\":false");

        mvc.perform(post("/public/clients/register").contentType(MediaType.APPLICATION_JSON).content(weak))
                .andExpect(status().isBadRequest());
    }

    @Test
    void practiceAreasArePublic() throws Exception {
        mvc.perform(get("/public/practice-areas")).andExpect(status().isOk());
    }

    // ---- annuaire

    @Test
    void theDirectoryRequiresALogin() throws Exception {
        mvc.perform(get("/platform/firms")).andExpect(status().isUnauthorized());
        when(directory.search(any(), any(), any())).thenReturn(List.of());
        mvc.perform(get("/platform/firms").with(as("PLATFORM_CLIENT"))).andExpect(status().isOk());
    }

    // ---- demandes de service

    @Test
    void onlyPlatformClientsCreateRequests() throws Exception {
        String body = "{\"firmId\":\"11111111-1111-1111-1111-111111111111\",\"subject\":\"Divorce\",\"message\":\"Bonjour\"}";

        mvc.perform(post("/platform/service-requests").with(as("LAWYER")).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(post("/platform/service-requests").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/platform/service-requests").with(as("PLATFORM_CLIENT")).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
    }

    @Test
    void onlyFirmStaffSeeAndDecideRequests() throws Exception {
        mvc.perform(get("/platform/service-requests/firm").with(as("PLATFORM_CLIENT"))).andExpect(status().isForbidden());
        mvc.perform(get("/platform/service-requests/firm").with(as("CLIENT"))).andExpect(status().isForbidden());
        for (String role : List.of("ADMIN", "LAWYER", "SECRETARY")) {
            mvc.perform(get("/platform/service-requests/firm").with(as(role))).andExpect(status().isOk());
        }
        mvc.perform(post("/platform/service-requests/11111111-1111-1111-1111-111111111111/accept").with(as("PLATFORM_CLIENT")))
                .andExpect(status().isForbidden());
    }

    // ---- administrateur de la plateforme

    @Test
    void platformAdminAreaIsReservedToThePlatformAdmin() throws Exception {
        when(stats.stats()).thenReturn(new PlatformStatsView(0, 0, 0, 0, 0, 0));

        mvc.perform(get("/platform/admin/stats")).andExpect(status().isUnauthorized());
        for (String role : List.of("ADMIN", "LAWYER", "SECRETARY", "CLIENT", "PLATFORM_CLIENT")) {
            mvc.perform(get("/platform/admin/stats").with(as(role))).andExpect(status().isForbidden());
        }
        mvc.perform(get("/platform/admin/stats").with(as("PLATFORM_ADMIN"))).andExpect(status().isOk());
        mvc.perform(post("/platform/admin/applications/11111111-1111-1111-1111-111111111111/approve").with(as("ADMIN")))
                .andExpect(status().isForbidden());
    }
}
