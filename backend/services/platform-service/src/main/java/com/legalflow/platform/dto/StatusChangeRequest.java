package com.legalflow.platform.dto;

import com.legalflow.platform.domain.FirmStatus;
import jakarta.validation.constraints.NotNull;

public record StatusChangeRequest(@NotNull FirmStatus status) {
}
