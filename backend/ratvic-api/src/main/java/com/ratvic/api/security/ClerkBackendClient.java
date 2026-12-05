package com.ratvic.api.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Looks up a Clerk user's primary email through Clerk's Backend API.
 *
 * <p>Only used when a session token carries no {@code email} claim, which is the default for
 * Clerk session tokens unless the token template is customised. Requires CLERK_SECRET_KEY; when
 * that is absent the resolver falls back to a clear "not provisioned" error instead of guessing.
 */
@Component
public class ClerkBackendClient {
    private static final Logger log = LoggerFactory.getLogger(ClerkBackendClient.class);
    private static final Duration TTL = Duration.ofMinutes(5);

    private final RatvicProperties.Clerk config;
    private final ObjectMapper mapper = new ObjectMapper();
    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private volatile RestClient client;

    private record CacheEntry(String email, Instant fetchedAt) {}

    public ClerkBackendClient(RatvicProperties properties) {
        this.config = properties.clerk();
    }

    public Optional<String> primaryEmail(String subject) {
        if (config == null || config.secretKey() == null || config.secretKey().isBlank()) return Optional.empty();

        CacheEntry cached = cache.get(subject);
        if (cached != null && cached.fetchedAt().plus(TTL).isAfter(Instant.now())) {
            return Optional.ofNullable(cached.email());
        }
        try {
            String body = client().get()
                    .uri("https://api.clerk.com/v1/users/{id}", subject)
                    .header("Authorization", "Bearer " + config.secretKey())
                    .retrieve()
                    .body(String.class);
            JsonNode user = mapper.readTree(body);
            String primaryId = user.path("primary_email_address_id").asText(null);
            String email = null;
            for (JsonNode address : user.path("email_addresses")) {
                if (primaryId == null || primaryId.equals(address.path("id").asText())) {
                    email = address.path("email_address").asText(null);
                    break;
                }
            }
            cache.put(subject, new CacheEntry(email, Instant.now()));
            return Optional.ofNullable(email);
        } catch (Exception e) {
            log.warn("Clerk user lookup failed for {}: {}", subject, e.getMessage());
            return Optional.empty();
        }
    }

    private RestClient client() {
        RestClient current = client;
        if (current != null) return current;
        synchronized (this) {
            if (client == null) client = RestClient.create();
            return client;
        }
    }
}
