package com.ratvic.api.auth;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.config.RatvicProperties;
import com.ratvic.api.organisation.Membership;
import com.ratvic.api.organisation.MembershipRepository;
import com.ratvic.api.organisation.MembershipStatus;
import com.ratvic.api.organisation.Role;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.ClerkBackendClient;
import com.ratvic.api.security.ClerkIdentity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Coexistence rules: a Clerk identity only ever *maps onto* an existing account. Organisation and
 * role come from PostgreSQL, and an unknown identity is refused rather than silently provisioned
 * into an empty workspace.
 */
class ClerkUserResolverTest {

    private final UUID orgId = UUID.randomUUID();
    private UserAccountRepository users;
    private MembershipRepository memberships;
    private ClerkBackendClient backend;
    private ClerkUserResolver resolver;

    @BeforeEach
    void setUp() {
        users = Mockito.mock(UserAccountRepository.class);
        memberships = Mockito.mock(MembershipRepository.class);
        backend = Mockito.mock(ClerkBackendClient.class);
        when(backend.primaryEmail(any())).thenReturn(Optional.empty());
        when(users.save(any(UserAccount.class))).thenAnswer(invocation -> invocation.getArgument(0));

        RatvicProperties properties = new RatvicProperties(
                new RatvicProperties.Security("test-secret-that-is-long-enough-for-hmac", 30, 14, List.of(), 120),
                new RatvicProperties.Storage("local", "/tmp"),
                new RatvicProperties.Email("resend", "", "RATVIC <hello@ratvic.in>", "hello@ratvic.in"),
                new RatvicProperties.Ai(false, 4000),
                new RatvicProperties.Media("local", "", "", "", "", "", "", "auto", true, 1, 900,
                        List.of(320), List.of("WEBP"), 0.82f, 160, 8000, "public", "/tmp"),
                new RatvicProperties.Clerk(true, "https://example.clerk.accounts.dev", "", "", "", true));

        resolver = new ClerkUserResolver(users, memberships, backend, properties);
    }

    private UserAccount account(String email) {
        UserAccount account = new UserAccount();
        account.setId(UUID.randomUUID());
        account.setEmail(email);
        account.setFullName("Test User");
        return account;
    }

    private Membership membership(UserAccount account, Role role, MembershipStatus status) {
        Membership membership = new Membership();
        membership.setOrgId(orgId);
        membership.setUserId(account.getId());
        membership.setEmail(account.getEmail());
        membership.setRole(role);
        membership.setStatus(status);
        return membership;
    }

    @Test
    @DisplayName("a known subject resolves to the account's workspace and role")
    void knownSubjectResolves() {
        UserAccount account = account("ops@ratvic.in");
        account.setExternalProvider("clerk");
        account.setExternalSubject("user_known");
        when(users.findByExternalProviderAndExternalSubject("clerk", "user_known")).thenReturn(Optional.of(account));
        when(memberships.findFirstByUserIdAndStatus(account.getId(), MembershipStatus.ACTIVE))
                .thenReturn(Optional.of(membership(account, Role.APPROVER, MembershipStatus.ACTIVE)));

        AppUserPrincipal principal = resolver.resolve(new ClerkIdentity("user_known", null, "Ops"));

        assertThat(principal.userId()).isEqualTo(account.getId());
        assertThat(principal.organisationId()).isEqualTo(orgId);
        assertThat(principal.role()).isEqualTo("APPROVER");
    }

    @Test
    @DisplayName("an unknown subject is linked to the existing account with the same email")
    void linksByEmail() {
        UserAccount account = account("ops@ratvic.in");
        when(users.findByExternalProviderAndExternalSubject("clerk", "user_new")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("ops@ratvic.in")).thenReturn(Optional.of(account));
        when(memberships.findFirstByUserIdAndStatus(account.getId(), MembershipStatus.ACTIVE))
                .thenReturn(Optional.of(membership(account, Role.ANALYST, MembershipStatus.ACTIVE)));

        resolver.resolve(new ClerkIdentity("user_new", "ops@ratvic.in", "Ops"));

        assertThat(account.getExternalSubject()).isEqualTo("user_new");
        assertThat(account.getExternalProvider()).isEqualTo("clerk");
    }

    @Test
    @DisplayName("when the token has no email, Clerk's Backend API supplies it")
    void fallsBackToBackendLookup() {
        UserAccount account = account("ops@ratvic.in");
        when(backend.primaryEmail("user_api")).thenReturn(Optional.of("ops@ratvic.in"));
        when(users.findByEmailIgnoreCase("ops@ratvic.in")).thenReturn(Optional.of(account));
        when(memberships.findFirstByUserIdAndStatus(account.getId(), MembershipStatus.ACTIVE))
                .thenReturn(Optional.of(membership(account, Role.OWNER, MembershipStatus.ACTIVE)));

        AppUserPrincipal principal = resolver.resolve(new ClerkIdentity("user_api", null, null));

        assertThat(principal.role()).isEqualTo("OWNER");
    }

    @Test
    @DisplayName("an identity with no matching account is refused, never auto-provisioned")
    void refusesUnknownIdentity() {
        when(users.findByExternalProviderAndExternalSubject("clerk", "user_stranger")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> resolver.resolve(new ClerkIdentity("user_stranger", "who@example.com", null)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("not linked to a RATVIC account");
    }

    @Test
    @DisplayName("an invited-only membership is not enough to sign in")
    void refusesInactiveMembership() {
        UserAccount account = account("invited@ratvic.in");
        account.setExternalProvider("clerk");
        account.setExternalSubject("user_invited");
        when(users.findByExternalProviderAndExternalSubject("clerk", "user_invited")).thenReturn(Optional.of(account));
        when(memberships.findFirstByUserIdAndStatus(account.getId(), MembershipStatus.ACTIVE))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> resolver.resolve(new ClerkIdentity("user_invited", null, null)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("no active workspace");
    }
}
