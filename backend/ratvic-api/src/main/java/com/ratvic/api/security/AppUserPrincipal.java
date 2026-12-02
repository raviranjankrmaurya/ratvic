package com.ratvic.api.security;

import java.util.UUID;

/** Authenticated principal: user, organisation and role travel together. */
public record AppUserPrincipal(UUID userId, UUID organisationId, String email, String role) {

    public boolean isOwner() { return "OWNER".equals(role); }
    public boolean isAdmin() { return "OWNER".equals(role) || "ADMIN".equals(role); }
    public boolean canApprove() { return isAdmin() || "APPROVER".equals(role); }
    public boolean canWrite() { return canApprove() || "ANALYST".equals(role); }
}
