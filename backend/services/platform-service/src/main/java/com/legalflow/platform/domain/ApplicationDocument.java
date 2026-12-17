package com.legalflow.platform.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

/** Pièce justificative (licence / autorisation d'exercer) jointe à une candidature, stockée à part des listes. */
@Entity
@Table(name = "firm_application_documents")
public class ApplicationDocument {

    @Id
    @Column(name = "application_id")
    private UUID applicationId;

    @Column(nullable = false)
    private String fileName;

    @Column(nullable = false, length = 120)
    private String contentType;

    @Column(nullable = false)
    private byte[] content;

    protected ApplicationDocument() {
    }

    public ApplicationDocument(UUID applicationId, String fileName, String contentType, byte[] content) {
        this.applicationId = applicationId;
        this.fileName = fileName;
        this.contentType = contentType;
        this.content = content;
    }

    public UUID getApplicationId() { return applicationId; }
    public String getFileName() { return fileName; }
    public String getContentType() { return contentType; }
    public byte[] getContent() { return content; }
}
