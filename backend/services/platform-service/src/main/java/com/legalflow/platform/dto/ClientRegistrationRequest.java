package com.legalflow.platform.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Inscription d'un client (sans cabinet). Le mot de passe doit contenir au moins une lettre et un chiffre. */
public record ClientRegistrationRequest(
        @NotBlank @Size(max = 120) String firstName,
        @NotBlank @Size(max = 120) String lastName,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Pattern(regexp = "^[+0-9 ().-]{6,32}$", message = "invalid phone number") String phone,
        @NotBlank @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$", message = "password must have 8-72 characters, letters and digits") String password,
        @AssertTrue(message = "terms must be accepted") boolean acceptTerms,
        @Pattern(regexp = "fr|ar|en", message = "unsupported locale") String locale) {
}
