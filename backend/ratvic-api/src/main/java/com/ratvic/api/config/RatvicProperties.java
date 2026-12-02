package com.ratvic.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "ratvic")
public record RatvicProperties(Security security, Storage storage, Email email, Ai ai) {

    public record Security(
            String jwtSecret,
            long accessTokenMinutes,
            long refreshTokenDays,
            List<String> corsOrigins,
            int rateLimitPerMinute) {}

    public record Storage(String provider, String localRoot) {}

    public record Email(String provider, String apiKey, String from, String replyTo) {}

    public record Ai(boolean enabled, int maxTokensPerRun) {}
}
