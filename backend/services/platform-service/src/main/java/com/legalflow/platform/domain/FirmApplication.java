package com.legalflow.platform.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/** Candidature d'un cabinet : soumise publiquement, validée ou refusée par l'administrateur de la plateforme. */
@Entity
@Table(name = "firm_applications")
public class FirmApplication {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ApplicationStatus status;

    @Column(nullable = false, length = 200)
    private String firmName;

    @Column(nullable = false, length = 200)
    private String barAssociation;

    @Column(nullable = false, length = 100)
    private String licenseNumber;

    @Column(nullable = false, length = 100)
    private String registrationNumber;

    @Column
    private Integer foundedYear;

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

    @Column(nullable = false, length = 120)
    private String adminFirstName;

    @Column(nullable = false, length = 120)
    private String adminLastName;

    @Column(nullable = false)
    private String adminEmail;

    @Column(nullable = false, length = 40)
    private String adminPhone;

    @Column(nullable = false, length = 8)
    private String locale;

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    @Column
    private LocalDateTime reviewedAt;

    @Column(length = 64)
    private String reviewedBy;

    @Column(length = 1000)
    private String rejectionReason;

    @Column(name = "law_firm_id")
    private UUID lawFirmId;

    protected FirmApplication() {
    }

    public FirmApplication(String firmName, String barAssociation, String licenseNumber, String registrationNumber,
                           Integer foundedYear, String address, String city, String country, String phone,
                           String contactEmail, String website, String description, String practiceAreas,
                           String adminFirstName, String adminLastName, String adminEmail, String adminPhone,
                           String locale) {
        this.id = UUID.randomUUID();
        this.status = ApplicationStatus.PENDING;
        this.firmName = firmName;
        this.barAssociation = barAssociation;
        this.licenseNumber = licenseNumber;
        this.registrationNumber = registrationNumber;
        this.foundedYear = foundedYear;
        this.address = address;
        this.city = city;
        this.country = country;
        this.phone = phone;
        this.contactEmail = contactEmail;
        this.website = website;
        this.description = description;
        this.practiceAreas = practiceAreas;
        this.adminFirstName = adminFirstName;
        this.adminLastName = adminLastName;
        this.adminEmail = adminEmail;
        this.adminPhone = adminPhone;
        this.locale = locale;
        this.submittedAt = LocalDateTime.now();
    }

    public void approve(UUID lawFirmId, String reviewer) {
        this.status = ApplicationStatus.APPROVED;
        this.lawFirmId = lawFirmId;
        this.reviewedBy = reviewer;
        this.reviewedAt = LocalDateTime.now();
        this.rejectionReason = null;
    }

    public void reject(String reason, String reviewer) {
        this.status = ApplicationStatus.REJECTED;
        this.rejectionReason = reason;
        this.reviewedBy = reviewer;
        this.reviewedAt = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public ApplicationStatus getStatus() { return status; }
    public String getFirmName() { return firmName; }
    public String getBarAssociation() { return barAssociation; }
    public String getLicenseNumber() { return licenseNumber; }
    public String getRegistrationNumber() { return registrationNumber; }
    public Integer getFoundedYear() { return foundedYear; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getCountry() { return country; }
    public String getPhone() { return phone; }
    public String getContactEmail() { return contactEmail; }
    public String getWebsite() { return website; }
    public String getDescription() { return description; }
    public String getPracticeAreas() { return practiceAreas; }
    public String getAdminFirstName() { return adminFirstName; }
    public String getAdminLastName() { return adminLastName; }
    public String getAdminEmail() { return adminEmail; }
    public String getAdminPhone() { return adminPhone; }
    public String getLocale() { return locale; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public String getReviewedBy() { return reviewedBy; }
    public String getRejectionReason() { return rejectionReason; }
    public UUID getLawFirmId() { return lawFirmId; }
}
