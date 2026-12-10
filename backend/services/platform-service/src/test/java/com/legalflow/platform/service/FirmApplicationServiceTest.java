package com.legalflow.platform.service;

import com.legalflow.platform.config.PlatformProperties;
import com.legalflow.platform.domain.ApplicationDocument;
import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.domain.Firm;
import com.legalflow.platform.domain.FirmApplication;
import com.legalflow.platform.dto.FirmApplicationRequest;
import com.legalflow.platform.dto.FirmApplicationView;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.keycloak.KeycloakAdminClient;
import com.legalflow.platform.mail.MailService;
import com.legalflow.platform.mail.MailTemplates;
import com.legalflow.platform.repository.ApplicationDocumentRepository;
import com.legalflow.platform.repository.FirmApplicationRepository;
import com.legalflow.platform.repository.FirmRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FirmApplicationServiceTest {

    private static final byte[] PDF = "%PDF-1.4 test".getBytes();

    private FirmApplicationRepository applications;
    private ApplicationDocumentRepository documents;
    private FirmRepository firms;
    private KeycloakAdminClient keycloak;
    private MailService mail;
    private FirmApplicationService service;

    private static FirmApplicationRequest request() {
        return new FirmApplicationRequest("Cabinet Alami", "Barreau de Casablanca", "LIC-2024-001", "RC-123456", 2015,
                "12 rue Hassan II", "Casablanca", "Maroc", "+212522000000", "contact@alami.test", "https://alami.test",
                "Droit des affaires", List.of("Droit des affaires", "Droit fiscal"), "Sara", "Alami", "sara@alami.test",
                "+212600000000", "fr", true);
    }

    private static MockMultipartFile pdf() {
        return new MockMultipartFile("license", "licence.pdf", "application/pdf", PDF);
    }

    private FirmApplication pending() {
        FirmApplication application = new FirmApplication("Cabinet Alami", "Barreau", "LIC-1", "RC-1", 2015, "adr", "Casa",
                "Maroc", "+212522000000", "c@alami.test", null, null, "Droit fiscal", "Sara", "Alami", "sara@alami.test",
                "+212600000000", "fr");
        when(applications.findById(application.getId())).thenReturn(Optional.of(application));
        when(documents.existsById(application.getId())).thenReturn(true);
        return application;
    }

    @BeforeEach
    void setUp() {
        applications = mock(FirmApplicationRepository.class);
        documents = mock(ApplicationDocumentRepository.class);
        firms = mock(FirmRepository.class);
        keycloak = mock(KeycloakAdminClient.class);
        mail = mock(MailService.class);
        service = new FirmApplicationService(applications, documents, firms, keycloak, mail, new PlatformProperties());
        when(applications.save(any(FirmApplication.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(keycloak.findUserIdByEmail(anyString())).thenReturn(Optional.empty());
        when(mail.send(anyString(), any(MailTemplates.Mail.class))).thenReturn(true);
    }

    // ------------------------------------------------------------ dépôt

    @Test
    void storesAPendingApplicationWithItsLicenseAndAcknowledgesByEmail() {
        var result = service.submit(request(), pdf());

        assertEquals("APPLICATION_RECEIVED", result.status());
        ArgumentCaptor<FirmApplication> saved = ArgumentCaptor.forClass(FirmApplication.class);
        verify(applications).save(saved.capture());
        assertEquals(ApplicationStatus.PENDING, saved.getValue().getStatus());
        assertEquals("Droit des affaires, Droit fiscal", saved.getValue().getPracticeAreas());
        verify(documents).save(any(ApplicationDocument.class));
        verify(mail).send(eq("sara@alami.test"), any(MailTemplates.Mail.class));
    }

    @Test
    void rejectsALicenseWhoseContentDoesNotMatchItsDeclaredType() {
        MockMultipartFile fake = new MockMultipartFile("license", "licence.pdf", "application/pdf", "not a pdf".getBytes());

        ApiException error = assertThrows(ApiException.class, () -> service.submit(request(), fake));

        assertEquals(415, error.getStatus().value());
        verify(applications, never()).save(any());
    }

    @Test
    void rejectsUnsupportedFileTypesAndMissingFiles() {
        MockMultipartFile exe = new MockMultipartFile("license", "x.exe", "application/octet-stream", PDF);
        assertEquals(415, assertThrows(ApiException.class, () -> service.submit(request(), exe)).getStatus().value());
        assertEquals(400, assertThrows(ApiException.class, () -> service.submit(request(), null)).getStatus().value());
    }

    @Test
    void rejectsADuplicateLicenseNumberOrAdministratorEmail() {
        when(applications.existsByLicenseNumberIgnoreCaseAndStatusIn(anyString(), anyCollection())).thenReturn(true);
        assertEquals(409, assertThrows(ApiException.class, () -> service.submit(request(), pdf())).getStatus().value());

        when(applications.existsByLicenseNumberIgnoreCaseAndStatusIn(anyString(), anyCollection())).thenReturn(false);
        when(keycloak.findUserIdByEmail("sara@alami.test")).thenReturn(Optional.of("existing"));
        assertEquals(409, assertThrows(ApiException.class, () -> service.submit(request(), pdf())).getStatus().value());
    }

    @Test
    void recognisesRealFileSignatures() {
        assertTrue(FirmApplicationService.matchesSignature("application/pdf", PDF));
        assertTrue(FirmApplicationService.matchesSignature("image/png", new byte[] {(byte) 0x89, 'P', 'N', 'G', 1}));
        assertTrue(FirmApplicationService.matchesSignature("image/jpeg", new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1}));
        assertFalse(FirmApplicationService.matchesSignature("image/png", PDF));
        assertFalse(FirmApplicationService.matchesSignature("application/pdf", new byte[] {1}));
    }

    // ------------------------------------------------------------ validation

    @Test
    void approvingCreatesTheFirmItsAdministratorAndSendsTheInvitation() {
        FirmApplication application = pending();
        when(keycloak.createUser(any())).thenReturn("kc-admin");

        FirmApplicationView view = service.approve(application.getId(), "reviewer");

        assertEquals(ApplicationStatus.APPROVED, view.status());
        assertNotNull(view.lawFirmId());
        ArgumentCaptor<KeycloakAdminClient.UserDraft> draft = ArgumentCaptor.forClass(KeycloakAdminClient.UserDraft.class);
        verify(keycloak).createUser(draft.capture());
        assertEquals(view.lawFirmId().toString(), draft.getValue().attributes().get("lawFirmId"));
        assertTrue(draft.getValue().requiredActions().contains("UPDATE_PASSWORD"));
        verify(keycloak).addRealmRole("kc-admin", "ADMIN");
        verify(keycloak).sendActionsEmail(eq("kc-admin"), anyList(), anyString(), anyString(), anyInt());
        ArgumentCaptor<Firm> firm = ArgumentCaptor.forClass(Firm.class);
        verify(firms).save(firm.capture());
        assertEquals(view.lawFirmId(), firm.getValue().getId());
    }

    @Test
    void approvingRollsBackTheKeycloakAccountWhenTheInvitationFails() {
        FirmApplication application = pending();
        when(keycloak.createUser(any())).thenReturn("kc-admin");
        doThrow(new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY, "smtp"))
                .when(keycloak).sendActionsEmail(anyString(), anyList(), anyString(), anyString(), anyInt());

        assertThrows(ApiException.class, () -> service.approve(application.getId(), "reviewer"));

        verify(keycloak).deleteUserQuietly("kc-admin");
        verify(firms, never()).save(any());
        assertEquals(ApplicationStatus.PENDING, application.getStatus());
    }

    @Test
    void approvingARevieweApplicationAgainIsAConflict() {
        FirmApplication application = pending();
        application.reject("no", "reviewer");

        assertEquals(409, assertThrows(ApiException.class, () -> service.approve(application.getId(), "reviewer")).getStatus().value());
        assertEquals(409, assertThrows(ApiException.class, () -> service.reject(application.getId(), "x", "reviewer")).getStatus().value());
    }

    @Test
    void approvingFailsWhenTheAdministratorEmailAlreadyExistsInKeycloak() {
        FirmApplication application = pending();
        when(keycloak.findUserIdByEmail("sara@alami.test")).thenReturn(Optional.of("existing"));

        assertEquals(409, assertThrows(ApiException.class, () -> service.approve(application.getId(), "reviewer")).getStatus().value());
        verify(keycloak, never()).createUser(any());
    }

    @Test
    void rejectingRecordsTheReasonAndNotifiesTheApplicant() {
        FirmApplication application = pending();

        FirmApplicationView view = service.reject(application.getId(), "Licence illisible", "reviewer");

        assertEquals(ApplicationStatus.REJECTED, view.status());
        assertEquals("Licence illisible", view.rejectionReason());
        verify(mail).send(eq("sara@alami.test"), any(MailTemplates.Mail.class));
        verify(keycloak, never()).createUser(any());
    }

    @Test
    void anUnknownApplicationIsNotFound() {
        UUID id = UUID.randomUUID();
        when(applications.findById(id)).thenReturn(Optional.empty());

        assertEquals(404, assertThrows(ApiException.class, () -> service.get(id)).getStatus().value());
    }
}
