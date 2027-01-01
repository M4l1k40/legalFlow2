package com.legalflow.notification.messaging;

import com.legalflow.events.DomainEventEnvelope;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.legalflow.notification.domain.Notification;
import com.legalflow.notification.domain.NotificationChannel;
import com.legalflow.notification.domain.NotificationRecipientType;
import com.legalflow.notification.domain.NotificationType;
import com.legalflow.notification.repository.NotificationRepository;
import com.legalflow.notification.repository.ProcessedEventRepository;
import com.legalflow.notification.service.NotificationDeliveryException;
import com.legalflow.notification.service.NotificationProvider;
import com.legalflow.notification.service.NotificationRecipientContact;
import com.legalflow.notification.service.NotificationRoutingService;
import com.legalflow.notification.service.NotificationRecipientContact;
import com.legalflow.notification.service.WhatsAppNotificationProvider;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationEventProcessorTest {

    @Test
    void processesANewDomainEventAndRejectsDuplicates() {
        NotificationRepository notificationRepository = mock(NotificationRepository.class);
        ProcessedEventRepository processedEventRepository = mock(ProcessedEventRepository.class);
        NotificationProvider emailProvider = mock(NotificationProvider.class);
        WhatsAppNotificationProvider whatsappProvider = new WhatsAppNotificationProvider(
                RestClient.builder(), "MOCK", "META", "https://graph.facebook.com/v22.0", "", "");
        when(emailProvider.channel()).thenReturn(NotificationChannel.EMAIL);

        NotificationEventMapper mapper = new NotificationEventMapper(new ObjectMapper());
        NotificationRoutingService routingService = new NotificationRoutingService(
                List.of(emailProvider, whatsappProvider));
        NotificationEventProcessor processor = new NotificationEventProcessor(
                mapper,
                notificationRepository,
                processedEventRepository,
                routingService,
                (recipient, firmId) -> new NotificationRecipientContact(
                        recipient.name(), recipient.email(), recipient.phone())
        );

        UUID lawFirmId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID lawyerId = UUID.fromString("22222222-2222-2222-2222-222222222222");
        UUID clientId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        UUID eventId = UUID.fromString("44444444-4444-4444-4444-444444444444");
        UUID aggregateId = UUID.fromString("55555555-5555-5555-5555-555555555555");

        when(notificationRepository.findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                eventId, lawFirmId, lawyerId, NotificationChannel.EMAIL))
                .thenReturn(Optional.empty());
        when(notificationRepository.findByEventIdAndLawFirmIdAndRecipientIdAndChannel(
                eventId, lawFirmId, clientId, NotificationChannel.WHATSAPP))
                .thenReturn(Optional.empty());
        when(notificationRepository.saveAndFlush(any(Notification.class))).thenAnswer(invocation -> {
            Notification notification = invocation.getArgument(0);
            if (notification.getId() == null) {
                ReflectionTestUtils.setField(notification, "id", UUID.randomUUID());
                ReflectionTestUtils.setField(notification, "createdAt", LocalDateTime.now());
            }
            return notification;
        });
        AtomicBoolean processed = new AtomicBoolean(false);
        when(processedEventRepository.existsById(eventId)).thenAnswer(invocation -> processed.get());
        when(processedEventRepository.saveAndFlush(any())).thenAnswer(invocation -> {
            processed.set(true);
            return invocation.getArgument(0);
        });

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("actor", recipient("SECRETARY", UUID.fromString("66666666-6666-6666-6666-666666666666"),
                lawFirmId, "Secretary A", "secretary@example.test", null));
        payload.put("lawyer", recipient("LAWYER", lawyerId, lawFirmId, "Lawyer A", "lawyer@example.test", null));
        payload.put("client", recipient("CLIENT", clientId, lawFirmId, "Client A", null, "+15550100"));

        DomainEventEnvelope event = new DomainEventEnvelope(
                eventId,
                "CASE_CREATED",
                Instant.now(),
                lawFirmId,
                "case-service",
                "LegalCase",
                aggregateId,
                payload
        );

        processor.process(event);

        // L'avocat est notifié ; l'auteur (la secrétaire) ne l'est pas.
        verify(notificationRepository, times(2)).saveAndFlush(any(Notification.class));
        verify(emailProvider, times(1)).send(any(Notification.class), any(NotificationRecipientContact.class));
        verify(processedEventRepository, times(1)).saveAndFlush(any());

        processor.process(event);

        verify(notificationRepository, times(2)).saveAndFlush(any(Notification.class));
        verify(processedEventRepository, times(1)).saveAndFlush(any());
        verify(emailProvider, times(1)).send(any(Notification.class), any(NotificationRecipientContact.class));
    }


@Test
void secretaryDocumentAddedNotifiesLawyerAndClientOnBothChannels() {
    NotificationRepository notificationRepository = mock(NotificationRepository.class);
    ProcessedEventRepository processedEventRepository = mock(ProcessedEventRepository.class);

    NotificationProvider emailProvider = mock(NotificationProvider.class);
    NotificationProvider whatsappProvider = mock(NotificationProvider.class);

    when(emailProvider.channel()).thenReturn(NotificationChannel.EMAIL);
    when(whatsappProvider.channel()).thenReturn(NotificationChannel.WHATSAPP);

    NotificationEventProcessor processor = new NotificationEventProcessor(
            new NotificationEventMapper(new ObjectMapper()),
            notificationRepository,
            processedEventRepository,
            new NotificationRoutingService(List.of(emailProvider, whatsappProvider)),
            (recipient, firmId) -> new NotificationRecipientContact(
                    recipient.name(), recipient.email(), recipient.phone())
    );

    UUID lawFirmId = UUID.fromString("11111111-1111-1111-1111-111111111111");
    UUID secretaryId = UUID.fromString("66666666-6666-6666-6666-666666666666");
    UUID lawyerId = UUID.fromString("22222222-2222-2222-2222-222222222222");
    UUID clientId = UUID.fromString("33333333-3333-3333-3333-333333333333");
    UUID eventId = UUID.randomUUID();

    when(notificationRepository.saveAndFlush(any(Notification.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("actor", recipient(
            "SECRETARY", secretaryId, lawFirmId,
            "Secretary A", "secretary@example.test", null));
    payload.put("lawyer", recipient(
            "LAWYER", lawyerId, lawFirmId,
            "Lawyer A", "lawyer@example.test", null));
    payload.put("client", recipient(
            "CLIENT", clientId, lawFirmId,
            "Client A", null, "+15550100"));

    DomainEventEnvelope event = new DomainEventEnvelope(
            eventId,
            "DOCUMENT_ADDED",
            Instant.now(),
            lawFirmId,
            "document-service",
            "DOCUMENT",
            UUID.randomUUID(),
            payload
    );

    processor.process(event);

    // Avocat : IN_APP + EMAIL.
    verify(notificationRepository, times(2)).saveAndFlush(argThat(notification ->
            lawyerId.equals(notification.getRecipientId())
                    && notification.getChannel() == NotificationChannel.IN_APP));

    verify(notificationRepository, times(2)).saveAndFlush(argThat(notification ->
            lawyerId.equals(notification.getRecipientId())
                    && notification.getChannel() == NotificationChannel.EMAIL));

    // Client : IN_APP + WHATSAPP.
    verify(notificationRepository, times(2)).saveAndFlush(argThat(notification ->
            clientId.equals(notification.getRecipientId())
                    && notification.getChannel() == NotificationChannel.IN_APP));

    verify(notificationRepository, times(2)).saveAndFlush(argThat(notification ->
            clientId.equals(notification.getRecipientId())
                    && notification.getChannel() == NotificationChannel.WHATSAPP));

    // Aucun envoi externe à la secrétaire.
    verify(emailProvider, times(1)).send(
            argThat(notification -> lawyerId.equals(notification.getRecipientId())),
            any(NotificationRecipientContact.class));

    verify(whatsappProvider, times(1)).send(
            argThat(notification -> clientId.equals(notification.getRecipientId())),
            any(NotificationRecipientContact.class));

    // Pas de notification dans la boîte commune pour l'action de la secrétaire.
    verify(notificationRepository, org.mockito.Mockito.never())
            .saveAndFlush(argThat(notification ->
                    lawFirmId.equals(notification.getRecipientId())));

    verify(processedEventRepository, times(1)).saveAndFlush(any());
}


    @Test
    void aClientCancellationAlsoReachesTheSecretariatInbox() {
        NotificationRepository notificationRepository = mock(NotificationRepository.class);
        NotificationProvider emailProvider = mock(NotificationProvider.class);
        when(emailProvider.channel()).thenReturn(NotificationChannel.EMAIL);
        WhatsAppNotificationProvider whatsappProvider = new WhatsAppNotificationProvider(
                RestClient.builder(), "MOCK", "META", "https://graph.facebook.com/v22.0", "", "");
        NotificationEventProcessor processor = new NotificationEventProcessor(
                new NotificationEventMapper(new ObjectMapper()),
                notificationRepository,
                mock(ProcessedEventRepository.class),
                new NotificationRoutingService(List.of(emailProvider, whatsappProvider)),
                (recipient, firmId) -> new NotificationRecipientContact(
                        recipient.name(), recipient.email(), recipient.phone()));
        when(notificationRepository.saveAndFlush(any(Notification.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UUID lawFirmId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID clientId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        Map<String, Object> client = recipient("CLIENT", clientId, lawFirmId, "Client A", null, "+15550100");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("actor", client);
        payload.put("client", client);

        processor.process(new DomainEventEnvelope(UUID.randomUUID(), "APPOINTMENT_CANCELLED", Instant.now(),
                lawFirmId, "appointment-service", "APPOINTMENT", UUID.randomUUID(), payload));

        verify(notificationRepository).saveAndFlush(argThat(notification ->
                notification.getRecipientType() == NotificationRecipientType.SECRETARY
                        && notification.getChannel() == NotificationChannel.IN_APP
                        && lawFirmId.equals(notification.getRecipientId())
                        // La phrase d'abord, le nom du client sur sa propre ligne ensuite.
                        && notification.getMessage().endsWith("\nClient : Client A")));
    }

    @Test
    void anActorIsNeverNotifiedOfTheirOwnAction() {
        NotificationRepository notificationRepository = mock(NotificationRepository.class);
        NotificationProvider emailProvider = mock(NotificationProvider.class);
        when(emailProvider.channel()).thenReturn(NotificationChannel.EMAIL);
        WhatsAppNotificationProvider whatsappProvider = new WhatsAppNotificationProvider(
                RestClient.builder(), "MOCK", "META", "https://graph.facebook.com/v22.0", "", "");
        NotificationEventProcessor processor = new NotificationEventProcessor(
                new NotificationEventMapper(new ObjectMapper()),
                notificationRepository,
                mock(ProcessedEventRepository.class),
                new NotificationRoutingService(List.of(emailProvider, whatsappProvider)),
                (recipient, firmId) -> new NotificationRecipientContact(
                        recipient.name(), recipient.email(), recipient.phone()));
        when(notificationRepository.saveAndFlush(any(Notification.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UUID lawFirmId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID secretaryId = UUID.fromString("66666666-6666-6666-6666-666666666666");
        UUID clientId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        Map<String, Object> secretary = recipient("SECRETARY", secretaryId, lawFirmId, "Secretary A", "s@example.test", null);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("actor", secretary);
        payload.put("client", recipient("CLIENT", clientId, lawFirmId, "Client A", null, "+15550100"));

        // La secrétaire marque une facture payée : le client est prévenu, pas elle.
        processor.process(new DomainEventEnvelope(UUID.randomUUID(), "PAYMENT_RECEIVED", Instant.now(),
                lawFirmId, "billing-service", "INVOICE", UUID.randomUUID(), payload));

        verify(notificationRepository, org.mockito.Mockito.never()).saveAndFlush(argThat(notification ->
                secretaryId.equals(notification.getRecipientId())));
        verify(notificationRepository, times(2)).saveAndFlush(argThat(notification ->
                clientId.equals(notification.getRecipientId())));
    }

    @Test
    void aClientPaymentDeclarationReachesTheSecretariatInbox() {
        NotificationRepository notificationRepository = mock(NotificationRepository.class);
        NotificationProvider emailProvider = mock(NotificationProvider.class);
        when(emailProvider.channel()).thenReturn(NotificationChannel.EMAIL);
        WhatsAppNotificationProvider whatsappProvider = new WhatsAppNotificationProvider(
                RestClient.builder(), "MOCK", "META", "https://graph.facebook.com/v22.0", "", "");
        NotificationEventProcessor processor = new NotificationEventProcessor(
                new NotificationEventMapper(new ObjectMapper()),
                notificationRepository,
                mock(ProcessedEventRepository.class),
                new NotificationRoutingService(List.of(emailProvider, whatsappProvider)),
                (recipient, firmId) -> new NotificationRecipientContact(
                        recipient.name(), recipient.email(), recipient.phone()));
        when(notificationRepository.saveAndFlush(any(Notification.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UUID lawFirmId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID clientId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        Map<String, Object> client = recipient("CLIENT", clientId, lawFirmId, "Client A", null, "+15550100");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("actor", client);
        payload.put("client", client);

        processor.process(new DomainEventEnvelope(UUID.randomUUID(), "PAYMENT_DECLARED", Instant.now(),
                lawFirmId, "appointment-service", "INVOICE", UUID.randomUUID(), payload));

        verify(notificationRepository).saveAndFlush(argThat(notification ->
                notification.getRecipientType() == NotificationRecipientType.SECRETARY
                        && notification.getChannel() == NotificationChannel.IN_APP
                        && lawFirmId.equals(notification.getRecipientId())));

        // L'auteur de la déclaration (le client) ne reçoit pas de notification pour sa propre action.
        verify(notificationRepository, never()).saveAndFlush(argThat(notification ->
                notification.getRecipientType() == NotificationRecipientType.CLIENT));
    }

    private Map<String, Object> recipient(String role, UUID recipientId, UUID lawFirmId,
                                         String name, String email, String phone) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("recipientId", recipientId);
        map.put("lawFirmId", lawFirmId);
        map.put("recipientRole", role);
        map.put("name", name);
        map.put("email", email);
        map.put("phone", phone);
        return map;
    }
}
