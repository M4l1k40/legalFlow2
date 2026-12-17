package com.legalflow.platform.service;

import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.domain.FirmStatus;
import com.legalflow.platform.domain.RequestStatus;
import com.legalflow.platform.dto.PlatformStatsView;
import com.legalflow.platform.repository.FirmApplicationRepository;
import com.legalflow.platform.repository.FirmRepository;
import com.legalflow.platform.repository.ServiceRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlatformStatsService {

    private final FirmApplicationRepository applications;
    private final FirmRepository firms;
    private final ServiceRequestRepository requests;

    public PlatformStatsService(FirmApplicationRepository applications, FirmRepository firms, ServiceRequestRepository requests) {
        this.applications = applications;
        this.firms = firms;
        this.requests = requests;
    }

    @Transactional(readOnly = true)
    public PlatformStatsView stats() {
        return new PlatformStatsView(applications.countByStatus(ApplicationStatus.PENDING),
                applications.countByStatus(ApplicationStatus.APPROVED), applications.countByStatus(ApplicationStatus.REJECTED),
                firms.countByStatus(FirmStatus.ACTIVE), firms.countByStatus(FirmStatus.SUSPENDED),
                requests.countByStatus(RequestStatus.PENDING));
    }
}
