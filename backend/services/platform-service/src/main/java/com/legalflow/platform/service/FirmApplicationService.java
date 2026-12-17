package com.legalflow.platform.service;

import com.legalflow.platform.config.PlatformProperties;
import com.legalflow.platform.domain.ApplicationDocument;
import com.legalflow.platform.domain.ApplicationStatus;
import com.legalflow.platform.domain.Firm;
import com.legalflow.platform.domain.FirmApplication;
import com.legalflow.platform.dto.FirmApplicationRequest;
import com.legalflow.platform.dto.FirmApplicationView;
import com.legalflow.platform.dto.LicenseFile;
import com.legalflow.platform.dto.RegistrationResult;
import com.legalflow.platform.exception.ApiException;
import com.legalflow.platform.keycloak.KeycloakAdminClient;
import com.legalflow.platform.mail.MailService;
import com.legalflow.platform.mail.MailTemplates;
import com.legalflow.platform.repository.ApplicationDocumentRepository;
import com.legalflow.platform.repository.FirmApplicationRepository;
import com.legalflow.platform.repository.FirmRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Cycle de vie d'une candidature de cabinet : dépôt public avec justificatif, puis validation (création automatique de
 * l'espace du cabinet et de son administrateur) ou refus motivé par l'administrateur de la plateforme.
 */
@Service
public class FirmApplicationService {

    static final long MAX_LICENSE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of("application/pdf", "image/png", "image/jpeg");
    private static final Set<ApplicationStatus> OPEN_STATUSES = EnumSet.of(ApplicationStatus.PENDING, ApplicationStatus.APPROVED);

    private final FirmApplicationRepository applications;
    private final ApplicationDocumentRepository documents;
    private final FirmRepository firms;
    private final KeycloakAdminClient keycloak;
    private final MailService mailService;
    private final PlatformProperties properties;

    public FirmApplicationService(FirmApplicationRepository applications, ApplicationDocumentRepository documents,
                                  FirmRepository firms, KeycloakAdminClient keycloak, MailService mailService,
                                  PlatformProperties properties) {
        this.applications = applications;
        this.documents = documents;
        this.firms = firms;
        this.keycloak = keycloak;
        this.mailService = mailService;
        this.properties = properties;
    }

    // ------------------------------------------------------------------ dépôt public

    @Transactional
    public RegistrationResult submit(FirmApplicationRequest request, MultipartFile license) {
        byte[] content = readLicense(license);
        String adminEmail = request.adminEmail().trim().toLowerCase(Locale.ROOT);
        if (applications.existsByLicenseNumberIgnoreCaseAndStatusIn(request.licenseNumber().trim(), OPEN_STATUSES)) {
            throw new ApiException(HttpStatus.CONFLICT, "An application with this license number already exists.");
        }
        if (applications.existsByAdminEmailIgnoreCaseAndStatusIn(adminEmail, OPEN_STATUSES)
                || emailKnownToIdentityProvider(adminEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "This email address is already registered.");
        }
        FirmApplication application = new FirmApplication(request.firmName().trim(), request.barAssociation().trim(),
                request.licenseNumber().trim(), request.registrationNumber().trim(), request.foundedYear(),
                request.address().trim(), request.city().trim(), request.country().trim(), request.phone().trim(),
                request.contactEmail().trim().toLowerCase(Locale.ROOT), blankToNull(request.website()),
                blankToNull(request.description()), joinAreas(request.practiceAreas()), request.adminFirstName().trim(),
                request.adminLastName().trim(), adminEmail, request.adminPhone().trim(),
                request.locale() == null ? "fr" : request.locale());
        applications.save(application);
        documents.save(new ApplicationDocument(application.getId(), safeName(license.getOriginalFilename()),
                license.getContentType(), content));
        boolean sent = mailService.send(adminEmail, MailTemplates.applicationReceived(application.getLocale(),
                application.getAdminFirstName() + " " + application.getAdminLastName(), application.getFirmName()));
        return new RegistrationResult("APPLICATION_RECEIVED", sent);
    }

    /**
     * Contrôle de confort au dépôt. La candidature doit pouvoir être enregistrée (et donc apparaître chez
     * l'administrateur de la plateforme) même si Keycloak est momentanément injoignable : l'unicité de l'adresse est
     * de toute façon revérifiée à la validation, avant toute création de compte.
     */
    private boolean emailKnownToIdentityProvider(String email) {
        try {
            return keycloak.findUserIdByEmail(email).isPresent();
        } catch (ApiException exception) {
            if (exception.getStatus() == HttpStatus.CONFLICT) {
                throw exception;
            }
            org.slf4j.LoggerFactory.getLogger(FirmApplicationService.class)
                    .warn("Keycloak indisponible au dépôt de la candidature : doublon d'e-mail revérifié à la validation.");
            return false;
        }
    }

    private byte[] readLicense(MultipartFile license) {
        if (license == null || license.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The license document is required.");
        }
        if (license.getSize() > MAX_LICENSE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "File too large (5 MB maximum).");
        }
        String type = license.getContentType() == null ? "" : license.getContentType().toLowerCase(Locale.ROOT);
        if (!ALLOWED_TYPES.contains(type)) {
            throw new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only PDF, PNG or JPEG files are accepted.");
        }
        try {
            byte[] bytes = license.getBytes();
            if (!matchesSignature(type, bytes)) {
                throw new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "The file content does not match its type.");
            }
            return bytes;
        } catch (IOException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The file could not be read.", exception);
        }
    }

    /** Contrôle du contenu réel (et pas seulement de l'en-tête déclaré par le navigateur). */
    static boolean matchesSignature(String type, byte[] b) {
        if (b.length < 4) {
            return false;
        }
        return switch (type) {
            case "application/pdf" -> b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F';
            case "image/png" -> (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
            case "image/jpeg" -> (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
            default -> false;
        };
    }

    private static String safeName(String raw) {
        String name = raw == null ? "" : raw.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}\"<>|:*?]", "_").trim();
        return name.isEmpty() ? "license" : (name.length() > 200 ? name.substring(name.length() - 200) : name);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String joinAreas(List<String> areas) {
        if (areas == null) {
            return null;
        }
        String joined = areas.stream().map(area -> area.replace(',', ' ').trim()).filter(area -> !area.isEmpty())
                .collect(Collectors.joining(", "));
        return joined.isEmpty() ? null : joined;
    }

    // ------------------------------------------------------------------ revue par l'administrateur de la plateforme

    @Transactional(readOnly = true)
    public List<FirmApplicationView> list(ApplicationStatus status) {
        List<FirmApplication> found = status == null ? applications.findAllByOrderBySubmittedAtDesc()
                : applications.findByStatusOrderBySubmittedAtDesc(status);
        return found.stream().map(application -> FirmApplicationView.from(application, documents.existsById(application.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public FirmApplicationView get(UUID id) {
        FirmApplication application = find(id);
        return FirmApplicationView.from(application, documents.existsById(id));
    }

    @Transactional(readOnly = true)
    public LicenseFile license(UUID id) {
        find(id);
        ApplicationDocument document = documents.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No license document for this application."));
        return new LicenseFile(document.getFileName(), document.getContentType(), document.getContent());
    }

    /**
     * Valide la candidature : crée le cabinet (son identifiant devient le {@code lawFirmId}), crée le compte de son
     * administrateur dans Keycloak avec le rôle ADMIN et lui envoie l'e-mail pour définir son mot de passe.
     * Si une étape échoue, le compte créé est supprimé : rien n'est validé à moitié.
     */
    @Transactional
    public FirmApplicationView approve(UUID id, String reviewer) {
        FirmApplication application = find(id);
        requirePending(application);
        if (keycloak.findUserIdByEmail(application.getAdminEmail()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "The administrator email is already registered in the identity provider.");
        }
        UUID lawFirmId = UUID.randomUUID();
        String userId = keycloak.createUser(new KeycloakAdminClient.UserDraft(application.getAdminEmail(),
                application.getAdminFirstName(), application.getAdminLastName(), application.getAdminPhone(), null,
                Map.of("lawFirmId", lawFirmId.toString()), List.of("UPDATE_PASSWORD", "VERIFY_EMAIL")));
        try {
            keycloak.addRealmRole(userId, "ADMIN");
            keycloak.sendActionsEmail(userId, List.of("UPDATE_PASSWORD", "VERIFY_EMAIL"), properties.getFrontendClientId(),
                    properties.verifiedRedirectUri(), 3 * 24 * 3600);
            firms.save(Firm.from(application, lawFirmId));
            application.approve(lawFirmId, reviewer);
            applications.save(application);
        } catch (RuntimeException exception) {
            keycloak.deleteUserQuietly(userId);
            throw exception;
        }
        return FirmApplicationView.from(application, documents.existsById(id));
    }

    @Transactional
    public FirmApplicationView reject(UUID id, String reason, String reviewer) {
        FirmApplication application = find(id);
        requirePending(application);
        application.reject(reason == null || reason.isBlank() ? null : reason.trim(), reviewer);
        applications.save(application);
        mailService.send(application.getAdminEmail(), MailTemplates.applicationRejected(application.getLocale(),
                application.getAdminFirstName() + " " + application.getAdminLastName(), application.getFirmName(),
                application.getRejectionReason()));
        return FirmApplicationView.from(application, documents.existsById(id));
    }

    private FirmApplication find(UUID id) {
        return applications.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found."));
    }

    private static void requirePending(FirmApplication application) {
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "This application has already been reviewed.");
        }
    }
}
