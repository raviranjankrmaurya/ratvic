package com.ratvic.api.auth;

import com.ratvic.api.common.ApiException;
import com.ratvic.api.config.RatvicProperties;
import com.ratvic.api.organisation.Membership;
import com.ratvic.api.organisation.MembershipRepository;
import com.ratvic.api.organisation.MembershipStatus;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.ClerkBackendClient;
import com.ratvic.api.security.ClerkIdentity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Maps a verified Clerk identity onto an existing platform account.
 *
 * <p>Clerk supplies identity only. Organisation, role and membership remain in this database, so
 * tenant isolation and the approval rules are untouched by the provider change.
 *
 * <p>Resolution order: known subject → email on the token → email from Clerk's Backend API →
 * explicit "not provisioned" error. An account is never created implicitly, because a user with
 * no workspace would then be authenticated against an empty organisation.
 */
@Service
public class ClerkUserResolver {
    private static final Logger log = LoggerFactory.getLogger(ClerkUserResolver.class);
    private static final String PROVIDER = "clerk";

    private final UserAccountRepository users;
    private final MembershipRepository memberships;
    private final ClerkBackendClient backend;
    private final RatvicProperties properties;

    public ClerkUserResolver(UserAccountRepository users, MembershipRepository memberships,
                             ClerkBackendClient backend, RatvicProperties properties) {
        this.users = users;
        this.memberships = memberships;
        this.backend = backend;
        this.properties = properties;
    }

    @Transactional
    public AppUserPrincipal resolve(ClerkIdentity identity) {
        if (identity == null || identity.subject() == null || identity.subject().isBlank()) {
            throw ApiException.forbidden("The identity token has no subject");
        }

        UserAccount account = users.findByExternalProviderAndExternalSubject(PROVIDER, identity.subject()).orElse(null);

        if (account == null) {
            String email = firstNonBlank(identity.email(), backend.primaryEmail(identity.subject()).orElse(null));
            if (email != null && properties.clerk().autoLinkByEmail()) {
                account = users.findByEmailIgnoreCase(email).orElse(null);
                if (account != null) {
                    account.setExternalProvider(PROVIDER);
                    account.setExternalSubject(identity.subject());
                    users.save(account);
                    log.info("Linked Clerk identity {} to existing account {}", identity.subject(), account.getId());
                }
            }
            if (account == null) {
                throw ApiException.forbidden(
                        "This sign-in is not linked to a RATVIC account. Ask an administrator to invite "
                                + (email == null ? "your address" : email) + " to a workspace first.");
            }
        }

        Membership membership = memberships
                .findFirstByUserIdAndStatus(account.getId(), MembershipStatus.ACTIVE)
                .orElseThrow(() -> ApiException.forbidden(
                        "This account has no active workspace. An administrator needs to activate the membership."));

        return new AppUserPrincipal(account.getId(), membership.getOrgId(), account.getEmail(),
                membership.getRole().name());
    }

    private static String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) return first;
        if (second != null && !second.isBlank()) return second;
        return null;
    }
}
