package com.legalflow.platform.dto;

import com.legalflow.platform.domain.Firm;
import com.legalflow.platform.domain.FirmStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Fiche d'un cabinet de l'annuaire. Aucune donnée interne (justificatifs, responsable du compte) n'y figure. */
public record FirmView(UUID id, String name, String city, String country, String address, String phone,
                       String contactEmail, String website, String description, List<String> practiceAreas,
                       String barAssociation, FirmStatus status, LocalDateTime createdAt) {

    public static FirmView from(Firm firm) {
        return new FirmView(firm.getId(), firm.getName(), firm.getCity(), firm.getCountry(), firm.getAddress(), firm.getPhone(),
                firm.getContactEmail(), firm.getWebsite(), firm.getDescription(),
                FirmApplicationView.splitAreas(firm.getPracticeAreas()), firm.getBarAssociation(), firm.getStatus(),
                firm.getCreatedAt());
    }
}
