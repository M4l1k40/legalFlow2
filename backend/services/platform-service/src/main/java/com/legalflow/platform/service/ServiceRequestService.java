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
import com.legalflow.platform.security.CurrentUser;
import com.legalflow.platform.repository.ServiceRequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Demandes de service d'un client inscrit à un cabinet. Quand le cabinet accepte : la fiche client est créée dans le
 * cabinet, le compte Keycloak du client reçoit {@code lawFirmId} + {@code clientId} et passe du rôle PLATFORM_CLIENT
 * au rôle CLIENT (après reconnexion, il accède à l'espace client du cabinet).
 */
@Service
public class ServiceRequestService {

    private final ServiceRequestRepository requests;
    private final FirmDirectoryService directory;
    private final ClientRecordGateway clientRecords;
    private final KeycloakAdminClient keycloak;
    private final MailService mailService;

    public ServiceRequestService(ServiceRequestRepository requests, FirmDirectoryService directory,
                                 ClientRecordGateway clientRecords, KeycloakAdminClient keycloak, MailService mailService) {
        this.requests = requests;
        this.directory = directory;
        this.clientRecords = clientRecords;
        this.keycloak = keycloak;
        this.mailService = mailService;
    }

    // ------------------------------------------------------------------ côté client

    @Transactional
    public ServiceRequestView create(CurrentUser client, ServiceRequestCreate request) {
        FirmView firm = directory.get(request.firmId()); // 404 si absent ou suspendu
        if (requests.existsByClientUserIdAndFirmIdAndStatus(client.id(), firm.id(), RequestStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, "You already have a pending request with this firm.");
        }
        String phone = keycloak.readAttribute(client.id(), "phone");
        ServiceRequest created = requests.save(new ServiceRequest(firm.id(), client.id(), nameOrDash(client.firstName()),
                nameOrDash(client.lastName()), client.email() == null ? "" : client.email(), phone,
                request.subject().trim(), request.message().trim(), blankToNull(request.practiceArea())));
        return ServiceRequestView.from(created, firm.name());
    }

    @Transactional(readOnly = true)
    public List<ServiceRequestView> mine(CurrentUser client) {
        return requests.findByClientUserIdOrderByCreatedAtDesc(client.id()).stream()
                .map(request -> ServiceRequestView.from(request, directory.nameOf(request.getFirmId()))).toList();
    }

    @Transactional
    public ServiceRequestView cancel(CurrentUser client, UUID id) {
        ServiceRequest request = requests.findById(id).filter(found -> found.getClientUserId().equals(client.id()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Request not found."));
        requirePending(request);
        request.decide(RequestStatus.CANCELLED, client.id(), null);
        return ServiceRequestView.from(requests.save(request), directory.nameOf(request.getFirmId()));
    }

    // ------------------------------------------------------------------ côté cabinet

    @Transactional(readOnly = true)
    public List<ServiceRequestView> forFirm(CurrentUser staff, RequestStatus status) {
        UUID firmId = requireFirm(staff);
        List<ServiceRequest> found = status == null ? requests.findByFirmIdOrderByCreatedAtDesc(firmId)
                : requests.findByFirmIdAndStatusOrderByCreatedAtDesc(firmId, status);
        String firmName = directory.nameOf(firmId);
        return found.stream().map(request -> ServiceRequestView.from(request, firmName)).toList();
    }

    @Transactional
    public ServiceRequestView accept(CurrentUser staff, UUID id, DecisionRequest decision) {
        UUID firmId = requireFirm(staff);
        ServiceRequest request = findForFirm(firmId, id);
        requirePending(request);
        UUID lawyerId = staff.hasRole("LAWYER") ? parse(staff.id()) : (decision == null ? null : decision.lawyerId());
        UUID clientId = clientRecords.createOrFind(staff.token(), firmId, request.getClientFirstName(), request.getClientLastName(),
                request.getClientEmail(), request.getClientPhone(), lawyerId);
        keycloak.mergeAttributes(request.getClientUserId(), Map.of("lawFirmId", firmId.toString(), "clientId", clientId.toString()));
        keycloak.removeRealmRole(request.getClientUserId(), ClientRegistrationService.ROLE_PLATFORM_CLIENT);
        keycloak.addRealmRole(request.getClientUserId(), "CLIENT");
        request.decide(RequestStatus.ACCEPTED, staff.id(), decision == null ? null : blankToNull(decision.note()));
        ServiceRequest saved = requests.save(request);
        // Un client appartient à un seul cabinet : ses autres demandes en attente sont annulées.
        for (ServiceRequest other : requests.findByClientUserIdOrderByCreatedAtDesc(request.getClientUserId())) {
            if (!other.getId().equals(saved.getId()) && other.getStatus() == RequestStatus.PENDING) {
                other.decide(RequestStatus.CANCELLED, staff.id(), "Client rattaché à un autre cabinet");
                requests.save(other);
            }
        }
        String firmName = directory.nameOf(firmId);
        mailService.send(request.getClientEmail(), MailTemplates.requestAccepted("fr",
                request.getClientFirstName() + " " + request.getClientLastName(), firmName));
        return ServiceRequestView.from(saved, firmName);
    }

    @Transactional
    public ServiceRequestView decline(CurrentUser staff, UUID id, DecisionRequest decision) {
        UUID firmId = requireFirm(staff);
        ServiceRequest request = findForFirm(firmId, id);
        requirePending(request);
        String note = decision == null ? null : blankToNull(decision.note());
        request.decide(RequestStatus.DECLINED, staff.id(), note);
        ServiceRequest saved = requests.save(request);
        String firmName = directory.nameOf(firmId);
        mailService.send(request.getClientEmail(), MailTemplates.requestDeclined("fr",
                request.getClientFirstName() + " " + request.getClientLastName(), firmName, note));
        return ServiceRequestView.from(saved, firmName);
    }

    // ------------------------------------------------------------------ utilitaires

    private static UUID requireFirm(CurrentUser staff) {
        if (staff.lawFirmId() == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account is not attached to a law firm.");
        }
        return staff.lawFirmId();
    }

    /** Une demande d'un autre cabinet est « introuvable » (isolation entre cabinets). */
    private ServiceRequest findForFirm(UUID firmId, UUID id) {
        return requests.findById(id).filter(found -> found.getFirmId().equals(firmId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Request not found."));
    }

    private static void requirePending(ServiceRequest request) {
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "This request has already been processed.");
        }
    }

    private static String nameOrDash(String value) {
        return value == null || value.isBlank() ? "—" : value;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static UUID parse(String value) {
        try {
            return UUID.fromString(value);
        } catch (RuntimeException exception) {
            return null;
        }
    }
}
