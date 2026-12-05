package com.ratvic.api.auth;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** Platform-level identity. Not tenant-scoped: one person may belong to several organisations. */
@Entity
@Table(name = "user_accounts")
@Getter
@Setter
public class UserAccount {
    @Id
    private UUID id = UUID.randomUUID();

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    /** Subject of the external identity provider (Clerk `user_…`). Null for password-only accounts. */
    @Column(name = "external_subject", length = 255)
    private String externalSubject;

    @Column(name = "external_provider", length = 40)
    private String externalProvider;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts = 0;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "last_login_at")
    private Instant lastLoginAt;
}
