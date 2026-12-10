package com.legalflow.platform.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/** Demande de service d'un client de la plateforme à un cabinet. Acceptée, elle ouvre au client l'espace du cabinet. */
@Entity
@Table(name = "service_requests")
public class ServiceRequest {

    @Id
    private UUID id;

    @Column(nullable = false)
    private UUID firmId;

    @Column(nullable = false, length = 64)
    private String clientUserId;

    @Column(nullable = false, length = 120)
    private String clientFirstName;

    @Column(nullable = false, length = 120)
    private String clientLastName;

    @Column(nullable = false)
    private String clientEmail;

    @Column(length = 40)
    private String clientPhone;

    @Column(nullable = false, length = 200)
    private String subject;

    @Column(nullable = false, length = 4000)
    private String message;

    @Column(length = 120)
    private String practiceArea;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private RequestStatus status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column
    private LocalDateTime decidedAt;

    @Column(length = 64)
    private String decidedBy;

    @Column(length = 1000)
    private String decisionNote;

    protected ServiceRequest() {
    }

    public ServiceRequest(UUID firmId, String clientUserId, String clientFirstName, String clientLastName,
                          String clientEmail, String clientPhone, String subject, String message, String practiceArea) {
        this.id = UUID.randomUUID();
        this.firmId = firmId;
        this.clientUserId = clientUserId;
        this.clientFirstName = clientFirstName;
        this.clientLastName = clientLastName;
        this.clientEmail = clientEmail;
        this.clientPhone = clientPhone;
        this.subject = subject;
        this.message = message;
        this.practiceArea = practiceArea;
        this.status = RequestStatus.PENDING;
        this.createdAt = LocalDateTime.now();
    }

    public void decide(RequestStatus newStatus, String decidedBy, String note) {
        this.status = newStatus;
        this.decidedBy = decidedBy;
        this.decisionNote = note;
        this.decidedAt = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public UUID getFirmId() { return firmId; }
    public String getClientUserId() { return clientUserId; }
    public String getClientFirstName() { return clientFirstName; }
    public String getClientLastName() { return clientLastName; }
    public String getClientEmail() { return clientEmail; }
    public String getClientPhone() { return clientPhone; }
    public String getSubject() { return subject; }
    public String getMessage() { return message; }
    public String getPracticeArea() { return practiceArea; }
    public RequestStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getDecidedAt() { return decidedAt; }
    public String getDecidedBy() { return decidedBy; }
    public String getDecisionNote() { return decisionNote; }
}
