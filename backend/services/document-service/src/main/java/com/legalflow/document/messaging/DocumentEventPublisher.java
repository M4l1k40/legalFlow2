
package com.legalflow.document.messaging;

import com.legalflow.document.domain.Document;
import com.legalflow.document.domain.DocumentVisibility;
import com.legalflow.document.integration.CaseServiceOwnershipVerifier.CaseDetails;
import com.legalflow.events.DomainEventEnvelope;
import com.legalflow.events.DomainEventPublisher;
import com.legalflow.events.EventActors;
import com.legalflow.events.EventRecipient;
import com.legalflow.events.EventTypes;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class DocumentEventPublisher {

    private static final Logger log =
            LoggerFactory.getLogger(DocumentEventPublisher.class);

    private static final String SOURCE = "document-service";

    private final DomainEventPublisher domainEventPublisher;

    public DocumentEventPublisher(DomainEventPublisher domainEventPublisher) {
        this.domainEventPublisher = domainEventPublisher;
    }

    public void documentAdded(Document document, CaseDetails legalCase) {
        try {
            Authentication authentication =
                    SecurityContextHolder.getContext().getAuthentication();

            boolean clientActor = hasRole(authentication, "CLIENT");
            boolean lawyerActor = hasRole(authentication, "LAWYER");
            boolean secretaryActor = hasRole(authentication, "SECRETARY");

            if (!clientActor && !lawyerActor && !secretaryActor) {
                return;
            }

            UUID lawFirmId = document.getLawFirmId();

            EventRecipient actor = EventActors.currentActor(lawFirmId);

            if (actor == null) {
                log.warn(
                        "Cannot publish document-added event: actor is missing for document {}",
                        document.getId()
                );
                return;
            }

            DocumentVisibility visibility = document.getVisibility();

            Map<String, Object> payload = new HashMap<>();

            payload.put("actor", actor);
            payload.put("visibility", visibility.name());

            // L'avocat est destinataire pour les trois types.
            payload.put(
                    "lawyer",
                    EventActors.lawyerRecipient(
                            legalCase.lawyerId(),
                            lawFirmId,
                            actor
                    )
            );

            // Le client reçoit uniquement les documents partagés.
            if (visibility == DocumentVisibility.CASE_MEMBERS) {
                payload.put(
                        "client",
                        EventActors.clientRecipient(
                                legalCase.clientId(),
                                lawFirmId,
                                actor
                        )
                );
            }

            String message = "Un nouveau document a été ajouté au dossier "
                    + legalCase.reference() + ".";

            payload.put("message", message);

            domainEventPublisher.publish(
                    DomainEventEnvelope.of(
                            EventTypes.DOCUMENT_ADDED,
                            lawFirmId,
                            SOURCE,
                            "DOCUMENT",
                            document.getId(),
                            payload
                    )
            );

        } catch (RuntimeException exception) {
            log.error(
                    "Could not publish document-added event for document {}",
                    document.getId(),
                    exception
            );
        }
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_" + role));
    }
}
