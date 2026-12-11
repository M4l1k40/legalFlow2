package com.legalflow.platform.controller;

import com.legalflow.platform.domain.RequestStatus;
import com.legalflow.platform.dto.DecisionRequest;
import com.legalflow.platform.dto.ServiceRequestCreate;
import com.legalflow.platform.dto.ServiceRequestView;
import com.legalflow.platform.security.CurrentUser;
import com.legalflow.platform.service.ServiceRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/platform/service-requests")
public class ServiceRequestController {

    private final ServiceRequestService service;

    public ServiceRequestController(ServiceRequestService service) {
        this.service = service;
    }

    // ---- client inscrit (sans cabinet)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PLATFORM_CLIENT')")
    public ServiceRequestView create(Authentication authentication, @Valid @RequestBody ServiceRequestCreate request) {
        return service.create(CurrentUser.from(authentication), request);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('PLATFORM_CLIENT')")
    public List<ServiceRequestView> mine(Authentication authentication) {
        return service.mine(CurrentUser.from(authentication));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('PLATFORM_CLIENT')")
    public ServiceRequestView cancel(Authentication authentication, @PathVariable UUID id) {
        return service.cancel(CurrentUser.from(authentication), id);
    }

    // ---- membres du cabinet

    @GetMapping("/firm")
    @PreAuthorize("hasAnyRole('ADMIN','LAWYER','SECRETARY')")
    public List<ServiceRequestView> forFirm(Authentication authentication, @RequestParam(required = false) RequestStatus status) {
        return service.forFirm(CurrentUser.from(authentication), status);
    }

    @PostMapping("/{id}/accept")
    @PreAuthorize("hasAnyRole('ADMIN','LAWYER','SECRETARY')")
    public ServiceRequestView accept(Authentication authentication, @PathVariable UUID id,
                                     @Valid @RequestBody(required = false) DecisionRequest decision) {
        return service.accept(CurrentUser.from(authentication), id, decision);
    }

    @PostMapping("/{id}/decline")
    @PreAuthorize("hasAnyRole('ADMIN','LAWYER','SECRETARY')")
    public ServiceRequestView decline(Authentication authentication, @PathVariable UUID id,
                                      @Valid @RequestBody(required = false) DecisionRequest decision) {
        return service.decline(CurrentUser.from(authentication), id, decision);
    }
}
