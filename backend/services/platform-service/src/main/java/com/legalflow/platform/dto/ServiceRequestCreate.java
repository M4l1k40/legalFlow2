package com.legalflow.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ServiceRequestCreate(
        @NotNull UUID firmId,
        @NotBlank @Size(max = 200) String subject,
        @NotBlank @Size(max = 4000) String message,
        @Size(max = 120) String practiceArea) {
}
