package com.ratvic.api.media;

import com.ratvic.api.config.RatvicProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The R2 adapter's URL and presigning behaviour. Presigning is a local computation over a
 * static credential, so this runs without network access or a real bucket.
 */
class R2PresignTest {

    private RatvicProperties.Media media(String publicBaseUrl) {
        return new RatvicProperties.Media("r2", "ratvic-media", "acc123", "AKIAEXAMPLE", "secret-example",
                publicBaseUrl, "", "auto", true, 20L * 1024 * 1024, 900, List.of(320), List.of("WEBP"), 0.82f, 160,
                8000, "public, max-age=31536000, immutable", "/tmp/media"), new RatvicProperties.Clerk(false, "", "", "", "", true));
    }

    @Test
    @DisplayName("private bucket yields a signed URL for the account endpoint and bucket")
    void presignsPrivateObject() {
        var storage = new R2MediaStorage(media(""));
        String url = storage.presignGet("media/org/1/v1/abc-320.webp", Duration.ofMinutes(15), "public, max-age=60");

        assertThat(url).startsWith("https://acc123.r2.cloudflarestorage.com/ratvic-media/media/org/1/v1/abc-320.webp");
        assertThat(url).contains("X-Amz-Signature=");
        assertThat(url).contains("X-Amz-Expires=900");
        // The secret itself must never appear in a URL handed to a client.
        assertThat(url).doesNotContain("secret-example");
    }

    @Test
    @DisplayName("a public base URL bypasses signing entirely")
    void usesPublicBaseUrlWhenConfigured() {
        var storage = new R2MediaStorage(media("https://cdn.ratvic.in/"));
        String url = storage.presignGet("media/org/1/v1/abc-320.webp", Duration.ofMinutes(15), "public, max-age=60");

        assertThat(url).isEqualTo("https://cdn.ratvic.in/media/org/1/v1/abc-320.webp");
        assertThat(url).doesNotContain("X-Amz-Signature");
    }

    @Test
    @DisplayName("missing credentials fail fast at startup, not at the first upload")
    void failsFastWithoutCredentials() {
        var incomplete = new RatvicProperties.Media("r2", "", "", "", "", "", "", "auto", true,
                1, 900, List.of(320), List.of("WEBP"), 0.82f, 160, 8000, "public", "/tmp"), new RatvicProperties.Clerk(false, "", "", "", "", true));
        assertThatThrownBy(() -> new R2MediaStorage(incomplete))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("R2_ACCOUNT_ID");
    }
}
