package com.legalflow.platform.security;

import com.legalflow.platform.config.PlatformProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limite le nombre d'envois (POST) sur les routes publiques d'inscription, par adresse IP, pour freiner la création
 * de comptes en masse et l'envoi d'e-mails en rafale. L'adresse réelle est lue dans X-Forwarded-For (posé par la gateway).
 */
@Component
public class PublicRateLimitFilter extends OncePerRequestFilter {

    private final PlatformProperties properties;
    private final Clock clock;
    private final ConcurrentHashMap<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    @Autowired
    public PublicRateLimitFilter(PlatformProperties properties) {
        this(properties, Clock.systemUTC());
    }

    PublicRateLimitFilter(PlatformProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !request.getRequestURI().startsWith("/public/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!allow(clientIp(request))) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"status\":429,\"error\":\"Too Many Requests\","
                    + "\"message\":\"Trop de tentatives. Réessayez dans quelques minutes.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    boolean allow(String ip) {
        long now = clock.millis();
        long windowStart = now - properties.getRateLimitWindowSeconds() * 1000L;
        Deque<Long> deque = hits.computeIfAbsent(ip, key -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < windowStart) {
                deque.pollFirst();
            }
            if (deque.size() >= properties.getRateLimitMaxRequests()) {
                return false;
            }
            deque.addLast(now);
        }
        if (hits.size() > 10_000) {
            hits.entrySet().removeIf(entry -> entry.getValue().isEmpty());
        }
        return true;
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
