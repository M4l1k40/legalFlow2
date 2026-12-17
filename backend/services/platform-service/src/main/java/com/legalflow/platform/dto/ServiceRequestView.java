package com.legalflow.platform.dto;

import com.legalflow.platform.domain.RequestStatus;
import com.legalflow.platform.domain.ServiceRequest;

import java.time.LocalDateTime;
import java.util.UUID;

public record ServiceRequestView(UUID id, UUID firmId, String firmName, RequestStatus status, String subject, String message,
                                 String practiceArea, String clientFirstName, String clientLastName, String clientEmail,
                                 String clientPhone, LocalDateTime createdAt, LocalDateTime decidedAt, String decisionNote) {

    public static ServiceRequestView from(ServiceRequest r, String firmName) {
        return new ServiceRequestView(r.getId(), r.getFirmId(), firmName, r.getStatus(), r.getSubject(), r.getMessage(),
                r.getPracticeArea(), r.getClientFirstName(), r.getClientLastName(), r.getClientEmail(), r.getClientPhone(),
                r.getCreatedAt(), r.getDecidedAt(), r.getDecisionNote());
    }
}
