package com.legalflow.platform.dto;

import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Décision sur une demande ou une candidature : motif / message facultatif, avocat à désigner (acceptation par le secrétariat). */
public record DecisionRequest(@Size(max = 1000) String note, UUID lawyerId) {
}
