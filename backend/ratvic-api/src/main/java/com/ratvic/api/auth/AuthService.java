package com.ratvic.api.auth;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.organisation.*;
import com.ratvic.api.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class AuthService {
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private final UserAccountRepository users;
    private final PasswordResetTokenRepository resetTokens;
    private final OrganisationRepository organisations;
    private final MembershipRepository memberships;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService audit;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserAccountRepository users, PasswordResetTokenRepository resetTokens,
                       OrganisationRepository organisations, MembershipRepository memberships,
                       PasswordEncoder passwordEncoder, JwtService jwtService, AuditService audit) {
        this.users = users;
        this.resetTokens = resetTokens;
        this.organisations = organisations;
        this.memberships = memberships;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.audit = audit;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("email_in_use", "An account with that email already exists");
        }
        UserAccount user = new UserAccount();
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        users.save(user);

        Organisation org = new Organisation();
        org.setName(request.organisationName().trim());
        org.setSlug(slugify(request.organisationName()));
        org.setStatus(OrganisationStatus.ACTIVE);
        organisations.save(org);

        Membership membership = new Membership();
        membership.setOrgId(org.getId());
        membership.setUserId(user.getId());
        membership.setEmail(email);
        membership.setFullName(user.getFullName());
        membership.setRole(Role.OWNER);
        membership.setStatus(MembershipStatus.ACTIVE);
        memberships.save(membership);

        audit.record(org.getId(), user.getId(), "auth.register", "organisation", org.getId(),
                "Organisation created with owner " + email);

        String token = jwtService.issueAccessToken(user.getId(), org.getId(), email, Role.OWNER.name());
        return new AuthDtos.AuthResponse(token, jwtService.accessTokenSeconds(),
                new AuthDtos.SessionUser(user.getId(), email, user.getFullName(), Role.OWNER.name(), org.getId(), org.getName()));
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        UserAccount user = users.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Email or password is incorrect"));

        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "account_locked",
                    "Too many failed attempts. Try again in a few minutes.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            registerFailedAttempt(user);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Email or password is incorrect");
        }
        if (!user.isEnabled()) {
            throw ApiException.forbidden("This account has been disabled");
        }

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(Instant.now());

        Membership membership = memberships.findFirstByUserIdAndStatus(user.getId(), MembershipStatus.ACTIVE)
                .orElseThrow(() -> ApiException.forbidden("Your account is not a member of any organisation"));
        Organisation org = organisations.findById(membership.getOrgId())
                .orElseThrow(() -> ApiException.notFound("Organisation"));

        audit.record(org.getId(), user.getId(), "auth.login", "user", user.getId(), "Successful sign-in");

        String token = jwtService.issueAccessToken(user.getId(), org.getId(), user.getEmail(), membership.getRole().name());
        return new AuthDtos.AuthResponse(token, jwtService.accessTokenSeconds(),
                new AuthDtos.SessionUser(user.getId(), user.getEmail(), user.getFullName(),
                        membership.getRole().name(), org.getId(), org.getName()));
    }

    /** Always returns the same message so the endpoint cannot be used to enumerate accounts. */
    @Transactional
    public void requestPasswordReset(AuthDtos.ForgotPasswordRequest request) {
        users.findByEmailIgnoreCase(request.email().trim()).ifPresent(user -> {
            byte[] bytes = new byte[32];
            random.nextBytes(bytes);
            String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

            PasswordResetToken token = new PasswordResetToken();
            token.setUserId(user.getId());
            token.setTokenHash(sha256(rawToken));
            token.setExpiresAt(Instant.now().plus(Duration.ofHours(2)));
            resetTokens.save(token);
            // Delivery is handled by NotificationService (Resend). The raw token is never logged.
        });
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest request) {
        PasswordResetToken token = resetTokens.findByTokenHash(sha256(request.token()))
                .orElseThrow(() -> ApiException.badRequest("invalid_token", "That reset link is not valid"));
        if (token.getUsedAt() != null || token.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("expired_token", "That reset link has expired. Request a new one.");
        }
        UserAccount user = users.findById(token.getUserId()).orElseThrow(() -> ApiException.notFound("Account"));
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        token.setUsedAt(Instant.now());
    }

    private void registerFailedAttempt(UserAccount user) {
        user.setFailedAttempts(user.getFailedAttempts() + 1);
        if (user.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
            user.setLockedUntil(Instant.now().plus(LOCK_DURATION));
        }
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private static String slugify(String name) {
        String base = name.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return base.isBlank() ? "org" : base;
    }
}
