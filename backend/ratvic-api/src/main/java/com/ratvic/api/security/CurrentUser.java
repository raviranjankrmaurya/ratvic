package com.ratvic.api.security;

import com.ratvic.api.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Small helper so controllers do not repeat principal plumbing. */
public final class CurrentUser {
    private CurrentUser() {}

    public static AppUserPrincipal require() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AppUserPrincipal principal)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "unauthenticated", "Sign in to continue");
        }
        return principal;
    }

    public static void requireAdmin() {
        if (!require().isAdmin()) throw ApiException.forbidden("Administrator role required");
    }

    public static void requireApprover() {
        if (!require().canApprove()) throw ApiException.forbidden("Approver role required");
    }
}
