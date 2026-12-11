package com.legalflow.platform.dto;

public record LicenseFile(String fileName, String contentType, byte[] content) {
}
