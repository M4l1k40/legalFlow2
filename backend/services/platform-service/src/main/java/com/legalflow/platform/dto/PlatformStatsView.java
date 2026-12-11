package com.legalflow.platform.dto;

public record PlatformStatsView(long pendingApplications, long approvedApplications, long rejectedApplications,
                                long activeFirms, long suspendedFirms, long pendingRequests) {
}
