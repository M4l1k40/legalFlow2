package com.legalflow.platform.security;

import com.legalflow.platform.config.PlatformProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PublicRateLimitFilterTest {

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-11-26T10:00:00Z");

        @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
        void advance(Duration duration) { now = now.plus(duration); }
    }

    private static PlatformProperties limits(int max, int windowSeconds) {
        PlatformProperties properties = new PlatformProperties();
        properties.setRateLimitMaxRequests(max);
        properties.setRateLimitWindowSeconds(windowSeconds);
        return properties;
    }

    @Test
    void blocksAnAddressOnceTheLimitIsReachedThenAllowsItAgainAfterTheWindow() {
        MutableClock clock = new MutableClock();
        PublicRateLimitFilter filter = new PublicRateLimitFilter(limits(3, 60), clock);

        assertTrue(filter.allow("1.2.3.4"));
        assertTrue(filter.allow("1.2.3.4"));
        assertTrue(filter.allow("1.2.3.4"));
        assertFalse(filter.allow("1.2.3.4"));
        assertTrue(filter.allow("5.6.7.8"));

        clock.advance(Duration.ofSeconds(61));
        assertTrue(filter.allow("1.2.3.4"));
    }

    @Test
    void answers429AndStopsTheChainOnPublicPosts() throws Exception {
        PublicRateLimitFilter filter = new PublicRateLimitFilter(limits(1, 60), new MutableClock());

        MockHttpServletRequest first = new MockHttpServletRequest("POST", "/public/clients/register");
        first.addHeader("X-Forwarded-For", "9.9.9.9, 10.0.0.1");
        MockHttpServletResponse ok = new MockHttpServletResponse();
        filter.doFilter(first, ok, new MockFilterChain());
        assertEquals(200, ok.getStatus());

        MockHttpServletRequest second = new MockHttpServletRequest("POST", "/public/clients/register");
        second.addHeader("X-Forwarded-For", "9.9.9.9");
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(second, blocked, new MockFilterChain());
        assertEquals(429, blocked.getStatus());
        assertTrue(blocked.getContentAsString().contains("429"));
    }

    @Test
    void ignoresGetRequestsAndOtherPaths() throws Exception {
        PublicRateLimitFilter filter = new PublicRateLimitFilter(limits(1, 60), new MutableClock());
        for (int i = 0; i < 5; i++) {
            MockHttpServletResponse get = new MockHttpServletResponse();
            filter.doFilter(new MockHttpServletRequest("GET", "/public/practice-areas"), get, new MockFilterChain());
            MockHttpServletResponse other = new MockHttpServletResponse();
            filter.doFilter(new MockHttpServletRequest("POST", "/platform/service-requests"), other, new MockFilterChain());
            assertEquals(200, get.getStatus());
            assertEquals(200, other.getStatus());
        }
    }
}
