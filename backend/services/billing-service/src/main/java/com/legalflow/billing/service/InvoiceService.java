package com.legalflow.billing.service;

import com.legalflow.billing.domain.Invoice;
import com.legalflow.billing.domain.InvoiceStatus;
import com.legalflow.billing.dto.InvoiceRequest;
import com.legalflow.billing.integration.CaseServiceOwnershipVerifier;
import com.legalflow.billing.messaging.InvoiceEventPublisher;
import org.springframework.beans.factory.annotation.Autowired;
import com.legalflow.billing.repository.InvoiceRepository;
import com.legalflow.billing.security.TenantContext;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class InvoiceService {

    private static final Map<InvoiceStatus, Set<InvoiceStatus>> TRANSITIONS = Map.of(
            InvoiceStatus.DRAFT, Set.of(InvoiceStatus.SENT, InvoiceStatus.CANCELLED),
            InvoiceStatus.SENT, Set.of(InvoiceStatus.PAID, InvoiceStatus.OVERDUE, InvoiceStatus.CANCELLED),
            InvoiceStatus.OVERDUE, Set.of(InvoiceStatus.PAID, InvoiceStatus.CANCELLED),
            InvoiceStatus.PAID, Set.of(),
            InvoiceStatus.CANCELLED, Set.of()
    );

    private final InvoiceRepository invoiceRepository;
    private final CaseServiceOwnershipVerifier caseServiceOwnershipVerifier;
    private InvoiceEventPublisher eventPublisher;

    /** Optionnel : absent des tests qui construisent le service à la main ; les événements sont alors ignorés. */
    @Autowired(required = false)
    public void setEventPublisher(InvoiceEventPublisher eventPublisher) {
        this.eventPublisher = eventPublisher;
    }

    public InvoiceService(InvoiceRepository invoiceRepository,
                          CaseServiceOwnershipVerifier caseServiceOwnershipVerifier) {
        this.invoiceRepository = invoiceRepository;
        this.caseServiceOwnershipVerifier = caseServiceOwnershipVerifier;
    }

    @Transactional(readOnly = true)
    public List<Invoice> getInvoices(UUID requestedLawFirmId) {
        UUID lawFirmId = TenantContext.requireLawFirmId();
        rejectMismatchedTenant(requestedLawFirmId, lawFirmId);
        if (TenantContext.isOfficeStaff()) {
            return invoiceRepository.findAllByLawFirmIdOrderByDueDateAsc(lawFirmId);
        }
        if (TenantContext.isLawyer()) {
            // Un avocat ne voit que les factures des dossiers dont il a la charge (le case-service décide).
            java.util.Map<UUID, Boolean> visibleCases = new java.util.HashMap<>();
            return invoiceRepository.findAllByLawFirmIdOrderByDueDateAsc(lawFirmId).stream()
                    .filter(invoice -> isCaseVisibleToCurrentUser(invoice.getCaseId(), visibleCases))
                    .toList();
        }
        // Un CLIENT ne voit que ses propres factures.
        return invoiceRepository.findAllByLawFirmIdAndClientIdOrderByDueDateAsc(lawFirmId, TenantContext.requireClientId());
    }

    @Transactional
    public Invoice createInvoice(InvoiceRequest request) {
        UUID lawFirmId = TenantContext.requireLawFirmId();
        rejectMismatchedTenant(request.getLawFirmId(), lawFirmId);

        if (invoiceRepository.existsByInvoiceNumberAndLawFirmId(request.getInvoiceNumber(), lawFirmId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invoice number already exists in this law firm.");
        }

        caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(request.getCaseId());

        Invoice invoice = new Invoice(
                lawFirmId,
                request.getCaseId(),
                request.getClientId(),
                request.getInvoiceNumber(),
                request.getDescription(),
                request.getAmount(),
                request.getDueDate(),
                InvoiceStatus.SENT,
                TenantContext.currentUserSubjectOrNull()
        );
        Invoice saved = invoiceRepository.save(invoice);
        if (eventPublisher != null) {
            eventPublisher.issued(saved);
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public Invoice getInvoice(UUID id) {
        UUID lawFirmId = TenantContext.requireLawFirmId();
        Invoice invoice = invoiceRepository.findByIdAndLawFirmId(id, lawFirmId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found: " + id));
        if (!TenantContext.isOfficeStaff()) {
            boolean visible = TenantContext.isLawyer()
                    ? isCaseVisibleToCurrentUser(invoice.getCaseId(), new java.util.HashMap<>())
                    : TenantContext.requireClientId().equals(invoice.getClientId());
            if (!visible) {
                // 404 plutôt que 403 : on ne révèle pas l'existence des factures des autres.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found: " + id);
            }
        }
        return invoice;
    }

    /** Un dossier est visible pour l'avocat courant si le case-service l'accepte (422 sinon). */
    private boolean isCaseVisibleToCurrentUser(UUID caseId, java.util.Map<UUID, Boolean> cache) {
        return cache.computeIfAbsent(caseId, id -> {
            try {
                caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(id);
                return true;
            } catch (ResponseStatusException exception) {
                if (exception.getStatusCode().value() == HttpStatus.UNPROCESSABLE_ENTITY.value()) {
                    return false;
                }
                throw exception;
            }
        });
    }

    @Transactional
    public Invoice updateInvoice(UUID id, InvoiceRequest request) {
        UUID lawFirmId = TenantContext.requireLawFirmId();
        rejectMismatchedTenant(request.getLawFirmId(), lawFirmId);

        Invoice invoice = getInvoice(id);
        // Une facture payée ou annulée est une pièce comptable figée : on ne change plus son montant ni son numéro.
        if (invoice.getStatus() == InvoiceStatus.PAID || invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A paid or cancelled invoice can no longer be modified (current status: " + invoice.getStatus() + ").");
        }
        caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(request.getCaseId());

        if (!invoice.getInvoiceNumber().equals(request.getInvoiceNumber())
                && invoiceRepository.existsByInvoiceNumberAndLawFirmId(request.getInvoiceNumber(), lawFirmId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invoice number already exists in this law firm.");
        }

        invoice.setCaseId(request.getCaseId());
        invoice.setClientId(request.getClientId());
        invoice.setInvoiceNumber(request.getInvoiceNumber());
        invoice.setDescription(request.getDescription());
        invoice.setAmount(request.getAmount());
        invoice.setDueDate(request.getDueDate());
        return invoiceRepository.save(invoice);
    }

    @Transactional
    public Invoice updateStatus(UUID id, String requestedStatus) {
        Invoice invoice = getInvoice(id);
        InvoiceStatus currentStatus = invoice.getStatus();
        InvoiceStatus nextStatus;
        try {
            nextStatus = InvoiceStatus.valueOf(requestedStatus.toUpperCase(java.util.Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unknown invoice status: " + requestedStatus);
        }

        Set<InvoiceStatus> allowed = TRANSITIONS.getOrDefault(currentStatus, Set.of());
        if (!allowed.contains(nextStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Invoice status transition from " + currentStatus + " to " + nextStatus + " is not allowed.");
        }

        invoice.setStatus(nextStatus);
        Invoice saved = invoiceRepository.save(invoice);
        if (eventPublisher != null) {
            if (nextStatus == InvoiceStatus.PAID) {
                eventPublisher.paid(saved);
            } else if (nextStatus == InvoiceStatus.OVERDUE) {
                eventPublisher.overdue(saved);
            }
        }
        return saved;
    }

    /**
     * Le client signale qu'il a payé (virement, espèces…). La facture reste « à régler » : seul le personnel du cabinet
     * peut la marquer comme payée après vérification. Sans effet si le paiement a déjà été déclaré.
     */
    @Transactional
    public Invoice declarePayment(UUID id) {
        Invoice invoice = getInvoice(id); // un client ne retrouve que ses propres factures (404 sinon)
        if (invoice.getStatus() != InvoiceStatus.SENT && invoice.getStatus() != InvoiceStatus.OVERDUE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only an unpaid invoice can be declared as paid (current status: " + invoice.getStatus() + ").");
        }
        if (invoice.getPaymentDeclaredAt() != null) {
            return invoice;
        }
        invoice.setPaymentDeclaredAt(java.time.LocalDateTime.now());
        Invoice saved = invoiceRepository.save(invoice);
        if (eventPublisher != null) {
            eventPublisher.paymentDeclared(saved);
        }
        return saved;
    }

    @Transactional
    public void deleteInvoice(UUID id) {
        Invoice invoice = getInvoice(id);
        invoiceRepository.delete(invoice);
    }

    private void rejectMismatchedTenant(UUID requestedLawFirmId, UUID authenticatedLawFirmId) {
        if (requestedLawFirmId != null && !authenticatedLawFirmId.equals(requestedLawFirmId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Requested lawFirmId does not match the authenticated law firm.");
        }
    }
}
