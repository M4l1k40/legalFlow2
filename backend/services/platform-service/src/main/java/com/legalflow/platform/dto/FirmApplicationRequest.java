package com.legalflow.platform.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Candidature d'un cabinet : identité du cabinet, preuves d'autorisation d'exercer et responsable du compte. */
public record FirmApplicationRequest(
        @NotBlank @Size(max = 200) String firmName,
        @NotBlank @Size(max = 200) String barAssociation,
        @NotBlank @Size(max = 100) String licenseNumber,
        @NotBlank @Size(max = 100) String registrationNumber,
        @Min(1900) @Max(2100) Integer foundedYear,
        @NotBlank @Size(max = 300) String address,
        @NotBlank @Size(max = 120) String city,
        @NotBlank @Size(max = 120) String country,
        @NotBlank @Pattern(regexp = "^[+0-9 ().-]{6,32}$", message = "invalid phone number") String phone,
        @NotBlank @Email @Size(max = 255) String contactEmail,
        @Pattern(regexp = "^(https?://.{3,250})?$", message = "website must start with http:// or https://") String website,
        @Size(max = 1500) String description,
        @Size(max = 12) List<@Size(max = 60) String> practiceAreas,
        @NotBlank @Size(max = 120) String adminFirstName,
        @NotBlank @Size(max = 120) String adminLastName,
        @NotBlank @Email @Size(max = 255) String adminEmail,
        @NotBlank @Pattern(regexp = "^[+0-9 ().-]{6,32}$", message = "invalid phone number") String adminPhone,
        @Pattern(regexp = "fr|ar|en", message = "unsupported locale") String locale,
        @AssertTrue(message = "the certification must be accepted") boolean certifyAccuracy) {
}
