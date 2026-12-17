package com.legalflow.platform.repository;

import com.legalflow.platform.domain.ApplicationDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ApplicationDocumentRepository extends JpaRepository<ApplicationDocument, UUID> {
}
