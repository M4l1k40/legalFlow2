package com.legalflow.platform.controller;

import com.legalflow.platform.dto.FirmView;
import com.legalflow.platform.service.FirmDirectoryService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Annuaire des cabinets validés : réservé aux utilisateurs connectés. */
@RestController
@RequestMapping("/platform/firms")
public class FirmDirectoryController {

    private final FirmDirectoryService directory;

    public FirmDirectoryController(FirmDirectoryService directory) {
        this.directory = directory;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public List<FirmView> search(@RequestParam(required = false) String q, @RequestParam(required = false) String city,
                                 @RequestParam(required = false) String area) {
        return directory.search(q, city, area);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public FirmView get(@PathVariable UUID id) {
        return directory.get(id);
    }
}
