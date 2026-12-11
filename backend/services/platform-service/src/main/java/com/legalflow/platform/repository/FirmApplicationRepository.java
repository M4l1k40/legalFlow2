package com.legalflow.platform.repository;

import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.domain.FirmApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface FirmApplicationRepository extends JpaRepository<FirmApplication, UUID> {

    List<FirmApplication> findByStatusOrderBySubmittedAtDesc(ApplicationStatus status);

    List<FirmApplication> findAllByOrderBySubmittedAtDesc();

    long countByStatus(ApplicationStatus status);

    boolean existsByLicenseNumberIgnoreCaseAndStatusIn(String licenseNumber, Collection<ApplicationStatus> statuses);

    boolean existsByAdminEmailIgnoreCaseAndStatusIn(String adminEmail, Collection<ApplicationStatus> statuses);
}
