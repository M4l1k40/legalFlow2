package com.legalflow.platform.controller;

import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.dto.DecisionRequest;
import com.legalflow.platform.dto.FirmApplicationView;
import com.legalflow.platform.dto.FirmView;
import com.legalflow.platform.dto.LicenseFile;
import com.legalflow.platform.dto.PlatformStatsView;
import com.legalflow.platform.dto.StatusChangeRequest;
import com.legalflow.platform.security.CurrentUser;
import com.legalflow.platform.service.FirmApplicationService;
import com.legalflow.platform.service.FirmDirectoryService;
import com.legalflow.platform.service.PlatformStatsService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

/** Espace de l'administrateur de la plateforme : validation des cabinets et gestion de l'annuaire. */
@RestController
@RequestMapping("/platform/admin")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class PlatformAdminController {

    private final FirmApplicationService applications;
    private final FirmDirectoryService directory;
    private final PlatformStatsService stats;

    public PlatformAdminController(FirmApplicationService applications, FirmDirectoryService directory, PlatformStatsService stats) {
        this.applications = applications;
        this.directory = directory;
        this.stats = stats;
    }

    @GetMapping("/stats")
    public PlatformStatsView stats() {
        return stats.stats();
    }

    @GetMapping("/applications")
    public List<FirmApplicationView> list(@RequestParam(required = false) ApplicationStatus status) {
        return applications.list(status);
    }

    @GetMapping("/applications/{id}")
    public FirmApplicationView get(@PathVariable UUID id) {
        return applications.get(id);
    }

    @GetMapping("/applications/{id}/license")
    public ResponseEntity<byte[]> license(@PathVariable UUID id) {
        LicenseFile file = applications.license(id);
        MediaType type;
        try {
            type = MediaType.parseMediaType(file.contentType());
        } catch (RuntimeException exception) {
            type = MediaType.APPLICATION_OCTET_STREAM;
        }
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(file.content());
    }

    @PostMapping("/applications/{id}/approve")
    public FirmApplicationView approve(Authentication authentication, @PathVariable UUID id) {
        return applications.approve(id, CurrentUser.from(authentication).id());
    }

    @PostMapping("/applications/{id}/reject")
    public FirmApplicationView reject(Authentication authentication, @PathVariable UUID id,
                                      @Valid @RequestBody(required = false) DecisionRequest decision) {
        return applications.reject(id, decision == null ? null : decision.note(), CurrentUser.from(authentication).id());
    }

    @GetMapping("/firms")
    public List<FirmView> firms() {
        return directory.listAll();
    }

    @PatchMapping("/firms/{id}/status")
    public FirmView setStatus(@PathVariable UUID id, @Valid @RequestBody StatusChangeRequest request) {
        return directory.setStatus(id, request.status());
    }
}
