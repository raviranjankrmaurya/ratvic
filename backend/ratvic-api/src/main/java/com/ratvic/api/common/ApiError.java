package com.ratvic.api.common;

import java.time.Instant;
import java.util.Map;

/** Uniform error envelope for every non-2xx response. */
public record ApiError(String code, String message, Map<String, String> errors, Instant timestamp, String path) {
    public static ApiError of(String code, String message, Map<String, String> errors, String path) {
        return new ApiError(code, message, errors == null ? Map.of() : errors, Instant.now(), path);
    }
}
