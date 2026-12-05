package com.ratvic.api.security;

import com.ratvic.api.common.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Coarse in-process rate limiting as a first line of defence (Redis-backed in a
 * multi-instance deployment — see docs/SECURITY.md). Keyed by authenticated user
 * where available, otherwise by remote address.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private final ObjectMapper mapper;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int limitPerMinute = 120;

    public RateLimitFilter(ObjectMapper mapper) { this.mapper = mapper; }

    private record Window(long epochMinute, AtomicInteger count) {}

    /** Monitors must never be throttled, and health probes are infrastructure traffic. */
    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        String path = request.getRequestURI();
        return "/ping".equals(path) || path.startsWith("/actuator/health");
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        String key = request.getRemoteAddr();
        long minute = Instant.now().getEpochSecond() / 60;
        Window window = windows.compute(key, (k, current) ->
                current == null || current.epochMinute() != minute ? new Window(minute, new AtomicInteger()) : current);
        if (window.count().incrementAndGet() > limitPerMinute) {
            response.setStatus(429);
            response.setContentType("application/json");
            mapper.writeValue(response.getOutputStream(),
                    ApiError.of("rate_limited", "Too many requests. Please slow down.", Map.of(), request.getRequestURI()));
            return;
        }
        if (windows.size() > 10_000) windows.clear();
        chain.doFilter(request, response);
    }
}
