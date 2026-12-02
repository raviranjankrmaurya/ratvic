package com.ratvic.api.media;

import java.time.Duration;

/**
 * Object-storage port for media binaries. Implementations: Cloudflare R2 (S3-compatible) in
 * production, local disk for development. Binaries never touch PostgreSQL or Redis.
 */
public interface MediaStorage {

    void put(String key, byte[] content, String contentType);

    byte[] get(String key);

    void delete(String key);

    boolean exists(String key);

    /**
     * Time-limited download URL. Returns the public URL instead when the bucket is published
     * through a custom domain, because a public object needs no signature.
     */
    String presignGet(String key, Duration ttl, String cacheControl);

    /** Canonical URL for an object: public base URL when configured, otherwise the key. */
    String url(String key);

    String providerName();
}
