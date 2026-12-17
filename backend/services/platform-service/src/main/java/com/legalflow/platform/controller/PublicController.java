package com.legalflow.platform.controller;

import com.legalflow.platform.dto.ClientRegistrationRequest;
import com.legalflow.platform.dto.FirmApplicationRequest;
import com.legalflow.platform.dto.RegistrationResult;
import com.legalflow.platform.service.ClientRegistrationService;
import com.legalflow.platform.service.FirmApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Routes publiques (sans connexion) : inscription d'un client et dépôt de la candidature d'un cabinet. */
@RestController
@RequestMapping("/public")
public class PublicController {

    /** Domaines d'exercice proposés dans les formulaires et l'annuaire. */
    public static final List<String> PRACTICE_AREAS = List.of("Droit de la famille", "Droit pénal", "Droit des affaires",
            "Droit immobilier", "Droit du travail", "Droit administratif", "Droit fiscal", "Propriété intellectuelle",
            "Droit des étrangers", "Contentieux civil", "Arbitrage et médiation", "Droit bancaire et financier");

    private final ClientRegistrationService clientRegistration;
    private final FirmApplicationService firmApplications;

    public PublicController(ClientRegistrationService clientRegistration, FirmApplicationService firmApplications) {
        this.clientRegistration = clientRegistration;
        this.firmApplications = firmApplications;
    }

    @PostMapping("/clients/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResult registerClient(@Valid @RequestBody ClientRegistrationRequest request) {
        return clientRegistration.register(request);
    }

    @PostMapping(path = "/firms/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResult applyFirm(@Valid @RequestPart("data") FirmApplicationRequest data,
                                        @RequestPart("license") MultipartFile license) {
        return firmApplications.submit(data, license);
    }

    @GetMapping("/practice-areas")
    public List<String> practiceAreas() {
        return PRACTICE_AREAS;
    }
}
