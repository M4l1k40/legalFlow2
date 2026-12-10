package com.legalflow.platform.repository;

import com.legalflow.platform.domain.RequestStatus;
import com.legalflow.platform.domain.ServiceRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, UUID> {

    List<ServiceRequest> findByClientUserIdOrderByCreatedAtDesc(String clientUserId);

    List<ServiceRequest> findByFirmIdOrderByCreatedAtDesc(UUID firmId);

    List<ServiceRequest> findByFirmIdAndStatusOrderByCreatedAtDesc(UUID firmId, RequestStatus status);

    boolean existsByClientUserIdAndFirmIdAndStatus(String clientUserId, UUID firmId, RequestStatus status);

    long countByStatus(RequestStatus status);
}
