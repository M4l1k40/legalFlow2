package com.legalflow.platform.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "legalflow.platform")
public class PlatformProperties {

    private String frontendUrl = "http://localhost:5173";
    private String frontendClientId = "legalflow-frontend";
    private String mailFrom = "no-reply@legalflow.local";
    private int rateLimitMaxRequests = 10;
    private int rateLimitWindowSeconds = 600;

    public String getFrontendUrl() { return frontendUrl; }
    public void setFrontendUrl(String frontendUrl) { this.frontendUrl = frontendUrl; }
    public String getFrontendClientId() { return frontendClientId; }
    public void setFrontendClientId(String frontendClientId) { this.frontendClientId = frontendClientId; }
    public String getMailFrom() { return mailFrom; }
    public void setMailFrom(String mailFrom) { this.mailFrom = mailFrom; }
    public int getRateLimitMaxRequests() { return rateLimitMaxRequests; }
    public void setRateLimitMaxRequests(int rateLimitMaxRequests) { this.rateLimitMaxRequests = rateLimitMaxRequests; }
    public int getRateLimitWindowSeconds() { return rateLimitWindowSeconds; }
    public void setRateLimitWindowSeconds(int rateLimitWindowSeconds) { this.rateLimitWindowSeconds = rateLimitWindowSeconds; }

    /** Adresse de retour des e-mails Keycloak (page affichée après la confirmation). */
    public String verifiedRedirectUri() {
        String base = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        return base + "/verified";
    }
}
