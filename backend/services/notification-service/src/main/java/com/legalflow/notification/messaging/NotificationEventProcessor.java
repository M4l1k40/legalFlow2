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
import com.legalflow.notification.service.RecipientContactDirectory;
import com.legalflow.notification.service.NotificationRoutingService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;

@Service
public class NotificationEventProcessor {

    /** Actions d'un client que le secrétariat du cabinet doit voir. */
    private static final Set<String> OFFICE_EVENTS = Set.of("CONSULTATION_CREATED", "APPOINTMENT_CANCELLED");

    private final NotificationEventMapper eventMapper;
    private final NotificationRepository notificationRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final NotificationRoutingService notificationRoutingService;
    private final RecipientContactDirectory recipientContactDirectory;

    public NotificationEventProcessor(NotificationEventMapper eventMapper,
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
        if (processedEventRepository.existsById(event.eventId())) {
            return;
        }

        MappedEventNotification mappedEvent = eventMapper.map(event);
        for (EventRecipient recipient : mappedEvent.recipients()) {
            NotificationRecipientType recipientType = NotificationRecipientType.valueOf(recipient.recipientRole());
            NotificationChannel channel = notificationRoutingService.channelFor(recipientType);
            if (notificationRepository.findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                    event.eventId(), event.lawFirmId(), recipient.recipientId(), channel).isPresent()) {
                continue;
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
                    event.aggregateId());

            notification = notificationRepository.saveAndFlush(notification);
            try {
                notificationRoutingService.send(notification,
                        recipientContactDirectory.contactFor(recipient, event.lawFirmId()));
                notification.markSent(LocalDateTime.now());
            } catch (NotificationDeliveryException exception) {
                notification.markFailed(exception.getMessage());
            } catch (RuntimeException exception) {
                notification.markFailed("Notification provider failed to send notification.");
            }
            notificationRepository.saveAndFlush(notification);
        }

        notifyOffice(event, mappedEvent);

        processedEventRepository.saveAndFlush(new ProcessedEvent(event.eventId(), event.lawFirmId(), event.eventType()));
    }

    /**
     * Boîte commune du secrétariat : notification dans l'application, rangée sous l'identifiant du cabinet
     * (aucun annuaire des secrétaires n'est disponible ici).
     */
    private void notifyOffice(DomainEventEnvelope event, MappedEventNotification mappedEvent) {
        if (!OFFICE_EVENTS.contains(event.eventType())
                || !(event.payload().get("actor") instanceof Map<?, ?> actor)
                || !EventRecipient.CLIENT.equals(actor.get("recipientRole"))) {
            return;
        }
        if (notificationRepository.findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                event.eventId(), event.lawFirmId(), event.lawFirmId(), NotificationChannel.IN_APP).isPresent()) {
            return;
        }
        String message = actor.get("name") instanceof String name && !name.isBlank()
                ? "Client : " + name + "\n" + mappedEvent.message()
                : mappedEvent.message();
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
                event.aggregateId());
        notification.markSent(LocalDateTime.now());
        notificationRepository.saveAndFlush(notification);
    }
}
