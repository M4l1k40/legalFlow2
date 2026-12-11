package com.legalflow.platform.dto;

/** Réponse des inscriptions publiques. {@code emailSent} indique si l'e-mail de confirmation a pu partir. */
public record RegistrationResult(String status, boolean emailSent) {
}
