package com.ratvic.api.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 2, max = 160) String organisationName,
            @NotBlank @Size(min = 10, max = 128) String password) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record ResetPasswordRequest(@NotBlank String token, @NotBlank @Size(min = 10, max = 128) String newPassword) {}

    public record SessionUser(UUID id, String email, String fullName, String role, UUID organisationId, String organisationName) {}

    public record AuthResponse(String accessToken, long expiresInSeconds, SessionUser user) {}

    public record MessageResponse(String message) {}
}
