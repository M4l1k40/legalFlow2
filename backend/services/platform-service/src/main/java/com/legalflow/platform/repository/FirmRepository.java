package com.legalflow.platform.repository;

import com.legalflow.platform.domain.Firm;
import com.legalflow.platform.domain.FirmStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FirmRepository extends JpaRepository<Firm, UUID> {

    List<Firm> findByStatusOrderByNameAsc(FirmStatus status);

    List<Firm> findAllByOrderByNameAsc();

    long countByStatus(FirmStatus status);
}
