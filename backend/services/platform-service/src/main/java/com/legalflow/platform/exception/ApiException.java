package com.legalflow.platform.exception;

import org.springframework.http.HttpStatus;

/** Erreur métier renvoyée telle quelle au client (statut HTTP + message lisible). */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public ApiException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
