package com.ratvic.api.security;

import com.ratvic.api.config.RatvicProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Verifies Clerk session tokens against the application's JWKS endpoint.
 *
 * <p>Signature and issuer are checked; nothing is trusted from the token beyond that. The
 * decoder caches keys and refreshes them when Clerk rotates a key id. When Clerk is disabled or
 * has no issuer configured, {@link #verify} is a no-op so password authentication is unaffected.
 */
@Component
public class ClerkTokenVerifier {
    private static final Logger log = LoggerFactory.getLogger(ClerkTokenVerifier.class);

    private final RatvicProperties.Clerk config;
    private volatile NimbusJwtDecoder decoder;

    public ClerkTokenVerifier(RatvicProperties properties) {
        this.config = properties.clerk();
        if (isEnabled()) {
            log.info("Clerk identity provider enabled (issuer={})", config.issuer());
        }
    }

    public boolean isEnabled() {
        return config != null && config.enabled() && config.issuer() != null && !config.issuer().isBlank();
    }

    public Optional<ClerkIdentity> verify(String token) {
        if (!isEnabled() || token == null || token.isBlank()) return Optional.empty();
        try {
            Jwt jwt = decoder().decode(token);
            return Optional.of(new ClerkIdentity(jwt.getSubject(), jwt.getClaimAsString("email"),
                    jwt.getClaimAsString("name")));
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("Clerk token rejected: {}", e.getMessage());
            return Optional.empty();
        }
    }

    private NimbusJwtDecoder decoder() {
        NimbusJwtDecoder current = decoder;
        if (current != null) return current;
        synchronized (this) {
            if (decoder == null) {
                String jwks = config.jwksUri() != null && !config.jwksUri().isBlank()
                        ? config.jwksUri()
                        : stripTrailingSlash(config.issuer()) + "/.well-known/jwks.json";
                NimbusJwtDecoder built = NimbusJwtDecoder.withJwkSetUri(jwks).build();

                OAuth2TokenValidator<Jwt> validator = JwtValidators.createDefaultWithIssuer(config.issuer());
                if (config.audience() != null && !config.audience().isBlank()) {
                    OAuth2TokenValidator<Jwt> audience = jwt -> jwt.getAudience() != null
                            && jwt.getAudience().contains(config.audience())
                            ? OAuth2TokenValidatorResult.success()
                            : OAuth2TokenValidatorResult.failure(
                                    new OAuth2Error("invalid_token", "Required audience is missing", null));
                    validator = new DelegatingOAuth2TokenValidator<>(validator, audience);
                }
                built.setJwtValidator(validator);
                decoder = built;
            }
            return decoder;
        }
    }

    private static String stripTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
