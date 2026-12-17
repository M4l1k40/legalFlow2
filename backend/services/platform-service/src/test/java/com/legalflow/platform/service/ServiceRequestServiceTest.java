package com.legalflow.platform.service;

import com.legalflow.platform.domain.RequestStatus;
import com.legalflow.platform.domain.ServiceRequest;
import com.legalflow.platform.dto.DecisionRequest;
import com.legalflow.platform.dto.FirmView;
import com.legalflow.platform.dto.ServiceRequestCreate;
import com.legalflow.platform.dto.ServiceRequestView;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.keycloak.KeycloakAdminClient;
import com.legalflow.platform.mail.MailService;
import com.legalflow.platform.mail.MailTemplates;
import com.legalflow.platform.repository.ServiceRequestRepository;
import com.legalflow.platform.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ServiceRequestServiceTest {

    private static final UUID FIRM = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID OTHER_FIRM = UUID.fromString("44444444-4444-4444-4444-444444444444");
    private static final UUID CLIENT_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final String LAWYER_SUB = "22222222-2222-2222-2222-222222222222";

    private ServiceRequestRepository requests;
    private FirmDirectoryService directory;
    private ClientRecordGateway clientRecords;
    private KeycloakAdminClient keycloak;
    private MailService mail;
    private ServiceRequestService service;

    private static CurrentUser platformClient() {
        return new CurrentUser("kc-client", "amina@example.test", "Amina", "Benali", null, Set.of("PLATFORM_CLIENT"), "client-token");
    }

    private static CurrentUser staff(String role, UUID firm) {
        return new CurrentUser(LAWYER_SUB, "staff@firm.test", "Sara", "Alami", firm, Set.of(role), "staff-token");
    }

    private ServiceRequest pendingRequest(UUID firm) {
        ServiceRequest request = new ServiceRequest(firm, "kc-client", "Amina", "Benali", "amina@example.test", "+212611111111",
                "Divorce", "Je souhaite...", "Droit de la famille");
        when(requests.findById(request.getId())).thenReturn(Optional.of(request));
        return request;
    }

    @BeforeEach
    void setUp() {
        requests = mock(ServiceRequestRepository.class);
        directory = mock(FirmDirectoryService.class);
        clientRecords = mock(ClientRecordGateway.class);
        keycloak = mock(KeycloakAdminClient.class);
        mail = mock(MailService.class);
        service = new ServiceRequestService(requests, directory, clientRecords, keycloak, mail);
        when(requests.save(any(ServiceRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(directory.nameOf(any())).thenReturn("Cabinet Alami");
        when(directory.get(FIRM)).thenReturn(new FirmView(FIRM, "Cabinet Alami", "Casablanca", "Maroc", "adr", "+212", "c@a.test",
                null, null, List.of(), "Barreau", null, null));
        when(requests.findByClientUserIdOrderByCreatedAtDesc(anyString())).thenReturn(List.of());
    }

    @Test
    void aClientCreatesARequestWithTheirTokenIdentity() {
        when(keycloak.readAttribute("kc-client", "phone")).thenReturn("+212611111111");

        ServiceRequestView view = service.create(platformClient(), new ServiceRequestCreate(FIRM, " Divorce ", "Bonjour", null));

        assertEquals(RequestStatus.PENDING, view.status());
        assertEquals("Divorce", view.subject());
        assertEquals("amina@example.test", view.clientEmail());
        assertEquals("+212611111111", view.clientPhone());
    }

    @Test
    void aSecondPendingRequestToTheSameFirmIsAConflict() {
        when(requests.existsByClientUserIdAndFirmIdAndStatus("kc-client", FIRM, RequestStatus.PENDING)).thenReturn(true);

        assertEquals(409, assertThrows(ApiException.class,
                () -> service.create(platformClient(), new ServiceRequestCreate(FIRM, "s", "m", null))).getStatus().value());
    }

    @Test
    void acceptingLinksTheClientToTheFirmInTheRightOrder() {
        ServiceRequest request = pendingRequest(FIRM);
        when(clientRecords.createOrFind(eq("staff-token"), eq(FIRM), eq("Amina"), eq("Benali"), eq("amina@example.test"),
                eq("+212611111111"), eq(UUID.fromString(LAWYER_SUB)))).thenReturn(CLIENT_ID);

        ServiceRequestView view = service.accept(staff("LAWYER", FIRM), request.getId(), null);

        assertEquals(RequestStatus.ACCEPTED, view.status());
        InOrder order = inOrder(clientRecords, keycloak, mail);
        order.verify(clientRecords).createOrFind(anyString(), any(), anyString(), anyString(), anyString(), any(), any());
        order.verify(keycloak).mergeAttributes("kc-client", Map.of("lawFirmId", FIRM.toString(), "clientId", CLIENT_ID.toString()));
        order.verify(keycloak).removeRealmRole("kc-client", "PLATFORM_CLIENT");
        order.verify(keycloak).addRealmRole("kc-client", "CLIENT");
        order.verify(mail).send(eq("amina@example.test"), any(MailTemplates.Mail.class));
    }

    @Test
    void whenTheSecretaryAcceptsTheChosenLawyerIsAssigned() {
        ServiceRequest request = pendingRequest(FIRM);
        UUID lawyer = UUID.randomUUID();
        when(clientRecords.createOrFind(anyString(), any(), anyString(), anyString(), anyString(), any(), eq(lawyer))).thenReturn(CLIENT_ID);

        service.accept(staff("SECRETARY", FIRM), request.getId(), new DecisionRequest("Bienvenue", lawyer));

        verify(clientRecords).createOrFind(anyString(), any(), anyString(), anyString(), anyString(), any(), eq(lawyer));
    }

    @Test
    void acceptingCancelsTheClientsOtherPendingRequests() {
        ServiceRequest request = pendingRequest(FIRM);
        ServiceRequest other = new ServiceRequest(OTHER_FIRM, "kc-client", "Amina", "Benali", "amina@example.test", null, "s", "m", null);
        when(requests.findByClientUserIdOrderByCreatedAtDesc("kc-client")).thenReturn(List.of(request, other));
        when(clientRecords.createOrFind(anyString(), any(), anyString(), anyString(), anyString(), any(), any())).thenReturn(CLIENT_ID);

        service.accept(staff("ADMIN", FIRM), request.getId(), null);

        assertEquals(RequestStatus.CANCELLED, other.getStatus());
    }

    @Test
    void aRequestOfAnotherFirmIsNotFound() {
        ServiceRequest request = pendingRequest(OTHER_FIRM);

        assertEquals(404, assertThrows(ApiException.class, () -> service.accept(staff("LAWYER", FIRM), request.getId(), null)).getStatus().value());
        assertEquals(404, assertThrows(ApiException.class, () -> service.decline(staff("LAWYER", FIRM), request.getId(), null)).getStatus().value());
        verify(keycloak, never()).mergeAttributes(anyString(), any());
    }

    @Test
    void anAlreadyProcessedRequestIsAConflict() {
        ServiceRequest request = pendingRequest(FIRM);
        request.decide(RequestStatus.DECLINED, "x", null);

        assertEquals(409, assertThrows(ApiException.class, () -> service.accept(staff("ADMIN", FIRM), request.getId(), null)).getStatus().value());
    }

    @Test
    void staffWithoutAFirmCannotProcessRequests() {
        assertEquals(403, assertThrows(ApiException.class, () -> service.forFirm(staff("ADMIN", null), null)).getStatus().value());
    }

    @Test
    void decliningNotifiesTheClientWithTheNote() {
        ServiceRequest request = pendingRequest(FIRM);

        ServiceRequestView view = service.decline(staff("SECRETARY", FIRM), request.getId(), new DecisionRequest("Hors périmètre", null));

        assertEquals(RequestStatus.DECLINED, view.status());
        assertEquals("Hors périmètre", view.decisionNote());
        verify(mail).send(eq("amina@example.test"), any(MailTemplates.Mail.class));
    }

    @Test
    void aClientCanOnlyCancelTheirOwnPendingRequest() {
        ServiceRequest request = pendingRequest(FIRM);
        CurrentUser stranger = new CurrentUser("someone-else", "x@x.test", "X", "Y", null, Set.of("PLATFORM_CLIENT"), "t");

        assertEquals(404, assertThrows(ApiException.class, () -> service.cancel(stranger, request.getId())).getStatus().value());
        assertEquals(RequestStatus.CANCELLED, service.cancel(platformClient(), request.getId()).status());
    }
}
