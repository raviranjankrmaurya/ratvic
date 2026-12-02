package com.ratvic.api.documents;

import java.io.InputStream;

/** Storage port. Local disk for development, S3-compatible object storage in production. */
public interface DocumentStorage {
    String put(String key, InputStream content, long length, String contentType);
    InputStream get(String key);
    void delete(String key);
    boolean exists(String key);
}
