package com.legalflow.platform.dto;

import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.domain.FirmApplication;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

public record FirmApplicationView(UUID id, ApplicationStatus status, String firmName, String barAssociation,
                                  String licenseNumber, String registrationNumber, Integer foundedYear, String address,
                                  String city, String country, String phone, String contactEmail, String website,
                                  String description, List<String> practiceAreas, String adminFirstName,
                                  String adminLastName, String adminEmail, String adminPhone, LocalDateTime submittedAt,
                                  LocalDateTime reviewedAt, String rejectionReason, UUID lawFirmId, boolean hasDocument) {

    public static FirmApplicationView from(FirmApplication a, boolean hasDocument) {
        return new FirmApplicationView(a.getId(), a.getStatus(), a.getFirmName(), a.getBarAssociation(), a.getLicenseNumber(),
                a.getRegistrationNumber(), a.getFoundedYear(), a.getAddress(), a.getCity(), a.getCountry(), a.getPhone(),
                a.getContactEmail(), a.getWebsite(), a.getDescription(), splitAreas(a.getPracticeAreas()), a.getAdminFirstName(),
                a.getAdminLastName(), a.getAdminEmail(), a.getAdminPhone(), a.getSubmittedAt(), a.getReviewedAt(),
                a.getRejectionReason(), a.getLawFirmId(), hasDocument);
    }

    public static List<String> splitAreas(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        return Arrays.stream(value.split(",")).map(String::trim).filter(item -> !item.isEmpty()).toList();
    }
}
