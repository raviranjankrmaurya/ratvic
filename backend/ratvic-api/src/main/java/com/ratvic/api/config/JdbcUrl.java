package com.ratvic.api.config;

import java.util.Locale;

/**
 * Normalises a database URL into the JDBC form Spring Boot requires.
 *
 * <p>Managed Postgres providers (Neon, Supabase, Railway) hand out a libpq URL —
 * {@code postgresql://user:pass@host/db?sslmode=require} — while the JDBC driver needs a
 * {@code jdbc:} prefix. Pasting the provider's string unchanged is the single most common
 * deploy failure ("URL must start with 'jdbc'"), so the prefix is added rather than demanded.
 */
public final class JdbcUrl {
    private JdbcUrl() {}

    public static String normalise(String url) {
        if (url == null) return null;
        String trimmed = url.trim();
        if (trimmed.isEmpty()) return trimmed;

        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("jdbc:")) return trimmed;

        if (lower.startsWith("postgresql://") || lower.startsWith("postgres://")) {
            // `postgres://` is not a JDBC sub-protocol; the driver only understands postgresql.
            String rest = trimmed.substring(trimmed.indexOf("://") + 3);
            return "jdbc:postgresql://" + rest;
        }
        return trimmed;
    }

    /** True when {@link #normalise} would change the value — used to log the rewrite once. */
    public static boolean needsNormalisation(String url) {
        String normalised = normalise(url);
        return url != null && normalised != null && !normalised.equals(url.trim());
    }
}
