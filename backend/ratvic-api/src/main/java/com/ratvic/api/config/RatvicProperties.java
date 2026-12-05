package com.ratvic.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "ratvic")
public record RatvicProperties(Security security, Storage storage, Email email, Ai ai, Media media, Clerk clerk) {

    public record Security(
            String jwtSecret,
            long accessTokenMinutes,
            long refreshTokenDays,
            List<String> corsOrigins,
            int rateLimitPerMinute) {}

    public record Storage(String provider, String localRoot) {}

    public record Email(String provider, String apiKey, String from, String replyTo) {}

    public record Ai(boolean enabled, int maxTokensPerRun) {}

    /**
     * Clerk is an additional identity provider: it verifies its own session JWTs and we map the
     * subject onto an existing user account. Organisation and role stay in PostgreSQL.
     */
    public record Clerk(
            boolean enabled,
            String issuer,
            String jwksUri,
            String audience,
            String secretKey,
            boolean autoLinkByEmail) {}

    /**
     * Media library configuration. `provider` is `r2` in production and `local` for development;
     * the R2 credentials come from the environment and are never exposed to a client.
     */
    public record Media(
            String provider,
            String bucket,
            String accountId,
            String accessKeyId,
            String secretAccessKey,
            String publicBaseUrl,
            String endpoint,
            /** S3 region: `auto` for Cloudflare R2, the project region for Supabase/B2. */
            String region,
            /** Keep the uploaded original alongside the variants. Off saves storage on small buckets. */
            boolean storeOriginal,
            long maxUploadBytes,
            long presignTtlSeconds,
            java.util.List<Integer> widths,
            java.util.List<String> formats,
            float quality,
            int thumbnailWidth,
            int maxDimension,
            String cacheControl,
            String localRoot) {}
}
