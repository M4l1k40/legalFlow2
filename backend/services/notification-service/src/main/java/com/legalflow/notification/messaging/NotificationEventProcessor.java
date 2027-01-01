
package com.legalflow.notification.messaging;

import com.legalflow.events.DomainEventEnvelope;
import com.legalflow.events.EventRecipient;
import com.legalflow.notification.domain.Notification;
import com.legalflow.notification.domain.NotificationChannel;
import com.legalflow.notification.domain.NotificationRecipientType;
import com.legalflow.notification.domain.ProcessedEvent;
import com.legalflow.notification.repository.NotificationRepository;
import com.legalflow.notification.repository.ProcessedEventRepository;
import com.legalflow.notification.service.NotificationDeliveryException;
import com.legalflow.notification.service.NotificationRoutingService;
import com.legalflow.notification.service.RecipientContactDirectory;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class NotificationEventProcessor {

    private static final Set<String> OFFICE_EVENTS = Set.of(
            "CONSULTATION_CREATED",
            "APPOINTMENT_CANCELLED",
            "PAYMENT_DECLARED",
            "DOCUMENT_ADDED"
    );

    private final NotificationEventMapper eventMapper;
    private final NotificationRepository notificationRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final NotificationRoutingService notificationRoutingService;
    private final RecipientContactDirectory recipientContactDirectory;

    public NotificationEventProcessor(
            NotificationEventMapper eventMapper,
            NotificationRepository notificationRepository,
            ProcessedEventRepository processedEventRepository,
            NotificationRoutingService notificationRoutingService,
            RecipientContactDirectory recipientContactDirectory) {

        this.eventMapper = eventMapper;
        this.notificationRepository = notificationRepository;
        this.processedEventRepository = processedEventRepository;
        this.notificationRoutingService = notificationRoutingService;
        this.recipientContactDirectory = recipientContactDirectory;
    }

    @Transactional
    public void process(DomainEventEnvelope event) {

        if (event == null || event.eventId() == null) {
            return;
        }

        // Éviter de traiter deux fois le même événement.
        if (processedEventRepository.existsById(event.eventId())) {
            return;
        }

        MappedEventNotification mappedEvent = eventMapper.map(event);

        for (EventRecipient recipient : mappedEvent.recipients()) {

            // Une notification dit ce qui arrive à quelqu'un, pas ce qu'il a fait lui-même :
            // l'auteur de l'action n'est jamais notifié, quel que soit l'événement.
            if (isActor(event, recipient)) {
                continue;
            }

            NotificationRecipientType recipientType =
                    NotificationRecipientType.valueOf(recipient.recipientRole());

            // DOCUMENT_ADDED :
            // notification IN_APP + canal externe habituel
            // pour l'avocat et le client.
            List<NotificationChannel> channels =
                    channelsFor(event.eventType(), recipientType);

            for (NotificationChannel channel : channels) {
                createNotification(
                        event,
                        mappedEvent,
                        recipient,
                        recipientType,
                        channel
                );
            }
        }

        // Notification éventuelle dans la boîte commune du secrétariat.
        notifyOffice(event, mappedEvent);

        processedEventRepository.saveAndFlush(
                new ProcessedEvent(
                        event.eventId(),
                        event.lawFirmId(),
                        event.eventType()
                )
        );
    }

    private List<NotificationChannel> channelsFor(
            String eventType,
            NotificationRecipientType recipientType) {

        if ("DOCUMENT_ADDED".equals(eventType)) {

            if (recipientType == NotificationRecipientType.CLIENT
                    || recipientType == NotificationRecipientType.LAWYER) {

                NotificationChannel externalChannel =
                        notificationRoutingService.channelFor(recipientType);

                return List.of(
                        NotificationChannel.IN_APP,
                        externalChannel
                );
            }
        }

        return List.of(
                notificationRoutingService.channelFor(recipientType)
        );
    }

    private void createNotification(
            DomainEventEnvelope event,
            MappedEventNotification mappedEvent,
            EventRecipient recipient,
            NotificationRecipientType recipientType,
            NotificationChannel channel) {

        // Éviter les doublons pour un même événement,
        // destinataire et canal.
        if (notificationRepository
                .findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                        event.eventId(),
                        event.lawFirmId(),
                        recipient.recipientId(),
                        channel
                ).isPresent()) {
            return;
        }

        Notification notification = new Notification(
                event.eventId(),
                event.lawFirmId(),
                recipient.recipientId(),
                recipientType,
                channel,
                mappedEvent.title(),
                mappedEvent.title(),
                mappedEvent.message(),
                mappedEvent.type(),
                "event",
                event.aggregateId()
        );

        notification = notificationRepository.saveAndFlush(notification);

        // IN_APP : enregistrement dans la boîte de réception.
        // Aucun appel à un fournisseur Email ou WhatsApp.
        if (channel == NotificationChannel.IN_APP) {
            notification.markSent(LocalDateTime.now());
            notificationRepository.saveAndFlush(notification);
            return;
        }

        try {
            notificationRoutingService.send(
                    notification,
                    recipientContactDirectory.contactFor(
                            recipient,
                            event.lawFirmId()
                    )
            );

            notification.markSent(LocalDateTime.now());

        } catch (NotificationDeliveryException exception) {
            notification.markFailed(exception.getMessage());

        } catch (RuntimeException exception) {
            notification.markFailed(
                    "Notification provider failed to send notification."
            );
        }

        notificationRepository.saveAndFlush(notification);
    }

    /**
     * Vérifie si le destinataire est l'auteur de l'événement.
     * Normalise les UUID car RabbitMQ peut désérialiser les identifiants
     * en String.
     */
    private boolean isActor(
            DomainEventEnvelope event,
            EventRecipient recipient) {

        if (!(event.payload().get("actor") instanceof Map<?, ?> actor)) {
            return false;
        }

        Object actorIdValue = actor.get("recipientId");
        Object actorRoleValue = actor.get("recipientRole");

        if (actorIdValue == null
                || actorRoleValue == null
                || recipient.recipientId() == null
                || recipient.recipientRole() == null) {
            return false;
        }

        try {
            UUID actorId = actorIdValue instanceof UUID uuid
                    ? uuid
                    : UUID.fromString(actorIdValue.toString());

            String actorRole = actorRoleValue.toString();

            return recipient.recipientId().equals(actorId)
                    && recipient.recipientRole().equalsIgnoreCase(actorRole);

        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    /**
     * Envoie une notification IN_APP à la boîte commune du secrétariat.
     *
     * Les actions des clients restent notifiées comme auparavant.
     * Les ajouts de documents par un avocat sont signalés au secrétariat,
     * sauf lorsque le document est LAWYER_ONLY.
     *
     * Une action effectuée par une secrétaire ne déclenche pas
     * de notification supplémentaire dans sa propre boîte commune.
     */
    private void notifyOffice(
            DomainEventEnvelope event,
            MappedEventNotification mappedEvent) {

        if (!OFFICE_EVENTS.contains(event.eventType())
                || !(event.payload().get("actor") instanceof Map<?, ?> actor)) {
            return;
        }

        Object actorRoleValue = actor.get("recipientRole");

        if (actorRoleValue == null) {
            return;
        }

        String actorRole = actorRoleValue.toString();

        boolean clientAction =
                EventRecipient.CLIENT.equals(actorRole);

        // Récupérer la visibilité du document.
        // CASE_MEMBERS est utilisé par défaut pour préserver
        // la compatibilité avec les anciens événements.
        Object visibilityValue = event.payload().get("visibility");

        String visibility = visibilityValue == null
                ? "CASE_MEMBERS"
                : visibilityValue.toString();

        // Un document LAWYER_ONLY ne doit jamais déclencher
        // de notification dans la boîte commune du secrétariat
        // lorsque l'auteur est l'avocat.
        boolean lawyerDocumentAction =
                "DOCUMENT_ADDED".equals(event.eventType())
                        && EventRecipient.LAWYER.equals(actorRole)
                        && !"LAWYER_ONLY".equals(visibility);

        if (!clientAction && !lawyerDocumentAction) {
            return;
        }

        // Éviter les doublons dans la boîte commune.
        if (notificationRepository
                .findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                        event.eventId(),
                        event.lawFirmId(),
                        event.lawFirmId(),
                        NotificationChannel.IN_APP
                ).isPresent()) {
            return;
        }

        String message;

        if (actor.get("name") instanceof String name && !name.isBlank()) {
            // La phrase d'abord, puis l'auteur sur sa propre ligne (l'écran la lit comme un détail).
            String actorLabel = clientAction ? "Client : " : "Avocat : ";
            message = mappedEvent.message() + "\n" + actorLabel + name;
        } else {
            message = mappedEvent.message();
        }

        Notification notification = new Notification(
                event.eventId(),
                event.lawFirmId(),
                event.lawFirmId(),
                NotificationRecipientType.SECRETARY,
                NotificationChannel.IN_APP,
                mappedEvent.title(),
                mappedEvent.title(),
                message,
                mappedEvent.type(),
                "event",
                event.aggregateId()
        );

        notification.markSent(LocalDateTime.now());

        notificationRepository.saveAndFlush(notification);
    }
}