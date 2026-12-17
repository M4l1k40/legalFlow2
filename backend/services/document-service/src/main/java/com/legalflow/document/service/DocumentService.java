
package com.legalflow.document.service;

import com.legalflow.document.domain.Document;
import com.legalflow.document.domain.DocumentVisibility;
import com.legalflow.document.dto.DocumentRequest;
import com.legalflow.document.dto.DocumentStatsResponse;
import com.legalflow.document.integration.CaseServiceOwnershipVerifier;
import com.legalflow.document.integration.CaseServiceOwnershipVerifier.CaseDetails;
import com.legalflow.document.messaging.DocumentEventPublisher;
import com.legalflow.document.repository.DocumentRepository;
import com.legalflow.document.security.TenantContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final CaseServiceOwnershipVerifier caseServiceOwnershipVerifier;

    /** Absent dans les tests unitaires qui construisent le service à la main. */
    @Autowired(required = false)
    private FileStorageService fileStorageService;

    /** Publisher facultatif pour conserver la compatibilité avec les tests existants. */
    @Autowired(required = false)
    private DocumentEventPublisher documentEventPublisher;

    public DocumentService(
            DocumentRepository documentRepository,
            CaseServiceOwnershipVerifier caseServiceOwnershipVerifier) {
        this.documentRepository = documentRepository;
        this.caseServiceOwnershipVerifier = caseServiceOwnershipVerifier;
    }

    @Transactional
    public Document createDocument(DocumentRequest request) {
        UUID lawFirmId = TenantContext.requireLawFirmId();

        CaseDetails legalCase =
                caseServiceOwnershipVerifier.getCaseDetails(request.getCaseId());

        UUID uploadedBy = TenantContext.currentUserIdOrNull();
        UUID uploadedByClientId = null;
        DocumentVisibility visibility = request.getVisibility();

        // Un client ne peut déposer que des documents partagés.
        if (TenantContext.hasRole("CLIENT")) {
            uploadedByClientId = TenantContext.requireClientId();
            visibility = DocumentVisibility.CASE_MEMBERS;
        }

        Document document = new Document(
                lawFirmId,
                request.getCaseId(),
                uploadedBy,
                uploadedByClientId,
                request.getFileName(),
                request.getFileType(),
                request.getFileSize(),
                request.getStorageKey(),
                request.getDescription(),
                visibility
        );

        Document saved = documentRepository.save(document);

        // Publier les événements pour les trois types de visibilité.
        // Le NotificationEventProcessor choisira les destinataires.
        if (documentEventPublisher != null
                && (TenantContext.hasRole("CLIENT")
                    || TenantContext.isLawyer()
                    || TenantContext.hasRole("SECRETARY"))) {
            documentEventPublisher.documentAdded(saved, legalCase);
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Document> getDocumentsByCase(UUID caseId) {
        UUID lawFirmId = TenantContext.requireLawFirmId();
        caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(caseId);

        return documentRepository.findAllByLawFirmIdAndCaseIdOrderByCreatedAtDesc(
                        lawFirmId, caseId)
                .stream()
                .filter(this::isVisibleByRole)
                .toList();
    }

    @Transactional(readOnly = true)
    public Document getDocument(UUID id) {
        UUID lawFirmId = TenantContext.requireLawFirmId();

        Document document = documentRepository.findByIdAndLawFirmId(id, lawFirmId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Document not found: " + id));

        if (!TenantContext.isOfficeStaff()) {
            try {
                caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(
                        document.getCaseId());
            } catch (ResponseStatusException exception) {
                if (exception.getStatusCode().value()
                        == HttpStatus.UNPROCESSABLE_ENTITY.value()) {
                    throw new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Document not found: " + id);
                }
                throw exception;
            }
        }

        if (!isVisibleByRole(document)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Document not found: " + id);
        }

        return document;
    }

    /**
     * Règles de visibilité :
     *
     * PRIVATE      : créateur du document et administrateur uniquement.
     * LAWYER_ONLY  : avocat et administrateur uniquement.
     * CASE_MEMBERS : membres autorisés du dossier.
     */
    private boolean isVisibleByRole(Document document) {
        DocumentVisibility visibility = document.getVisibility();

        if (TenantContext.hasRole("CLIENT")) {
            if (document.getUploadedByClientId() != null) {
                return document.getUploadedByClientId()
                        .equals(TenantContext.requireClientId());
            }

            return visibility == DocumentVisibility.CASE_MEMBERS;
        }

        if (visibility == DocumentVisibility.LAWYER_ONLY) {
            return TenantContext.hasRole("ADMIN")
                    || TenantContext.isLawyer();
        }

        if (visibility == DocumentVisibility.PRIVATE) {
            return TenantContext.isStaff();
        }

        return true;
    }

    /**
     * Comptage des documents accessibles par l'utilisateur.
     */
    @Transactional(readOnly = true)
    public DocumentStatsResponse getStats(
            Instant weekStart,
            Instant todayStart) {

        UUID lawFirmId = TenantContext.requireLawFirmId();

        List<Document> visible = documentRepository
                .findAllByLawFirmIdOrderByCreatedAtDesc(lawFirmId)
                .stream()
                .filter(this::isVisibleByRole)
                .toList();

        ZoneId zone = ZoneId.systemDefault();
        LocalDateTime week = LocalDateTime.ofInstant(weekStart, zone);
        LocalDateTime today = LocalDateTime.ofInstant(todayStart, zone);

        return new DocumentStatsResponse(
                visible.size(),
                createdSince(visible, week),
                createdSince(visible, today)
        );
    }

    private static long createdSince(
            List<Document> documents,
            LocalDateTime since) {

        return documents.stream()
                .filter(document -> document.getCreatedAt() != null
                        && !document.getCreatedAt().isBefore(since))
                .count();
    }

    @Transactional
    public Document updateDocument(UUID id, DocumentRequest request) {
        Document document = getDocument(id);

        caseServiceOwnershipVerifier.verifyCaseBelongsToCurrentTenant(
                request.getCaseId());

        document.setCaseId(request.getCaseId());
        document.setFileName(request.getFileName());
        document.setFileType(request.getFileType());
        document.setFileSize(request.getFileSize());
        document.setStorageKey(request.getStorageKey());
        document.setDescription(request.getDescription());
        document.setVisibility(request.getVisibility());

        return documentRepository.save(document);
    }

    @Transactional
    public void deleteDocument(UUID id) {
        Document document = getDocument(id);
        documentRepository.delete(document);
        removeStoredFileAfterCommit(document.getStorageKey());
    }

    /**
     * Le fichier est supprimé uniquement après validation de la transaction.
     */
    private void removeStoredFileAfterCommit(String storageKey) {
        if (fileStorageService == null) {
            return;
        }

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            fileStorageService.deleteQuietly(storageKey);
                        }
                    });
        } else {
            fileStorageService.deleteQuietly(storageKey);
        }
    }
}
