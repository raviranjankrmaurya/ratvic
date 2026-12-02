package com.ratvic.api.common;

import java.util.UUID;

/**
 * Request-scoped tenant. Populated only from the authenticated principal — never
 * from a request parameter or header, so a caller cannot select another tenant.
 */
public final class TenantContext {
    private static final ThreadLocal<UUID> CURRENT = new ThreadLocal<>();

    private TenantContext() {}

    public static void set(UUID organisationId) { CURRENT.set(organisationId); }

    public static UUID require() {
        UUID id = CURRENT.get();
        if (id == null) {
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED, "no_tenant",
                    "No organisation context on this request");
        }
        return id;
    }

    public static UUID orNull() { return CURRENT.get(); }

    public static void clear() { CURRENT.remove(); }
}
