package com.legalflow.platform.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/** Cabinet validé. Son identifiant est le {@code lawFirmId} porté par les jetons de tous ses utilisateurs. */
@Entity
@Table(name = "firms")
public class Firm {

    @Id
    private UUID id;

    @Column(nullable = false)
    private UUID applicationId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 200)
    private String barAssociation;

    @Column(nullable = false, length = 300)
    private String address;

    @Column(nullable = false, length = 120)
    private String city;

    @Column(nullable = false, length = 120)
    private String country;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(nullable = false)
    private String contactEmail;

    @Column
    private String website;

    @Column(length = 1500)
    private String description;

    @Column(length = 500)
    private String practiceAreas;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private FirmStatus status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected Firm() {
    }

    public static Firm from(FirmApplication application, UUID lawFirmId) {
        Firm firm = new Firm();
        firm.id = lawFirmId;
        firm.applicationId = application.getId();
        firm.name = application.getFirmName();
        firm.barAssociation = application.getBarAssociation();
        firm.address = application.getAddress();
        firm.city = application.getCity();
        firm.country = application.getCountry();
        firm.phone = application.getPhone();
        firm.contactEmail = application.getContactEmail();
        firm.website = application.getWebsite();
        firm.description = application.getDescription();
        firm.practiceAreas = application.getPracticeAreas();
        firm.status = FirmStatus.ACTIVE;
        firm.createdAt = LocalDateTime.now();
        return firm;
    }

    public void setStatus(FirmStatus status) { this.status = status; }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getName() { return name; }
    public String getBarAssociation() { return barAssociation; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getCountry() { return country; }
    public String getPhone() { return phone; }
    public String getContactEmail() { return contactEmail; }
    public String getWebsite() { return website; }
    public String getDescription() { return description; }
    public String getPracticeAreas() { return practiceAreas; }
    public FirmStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
