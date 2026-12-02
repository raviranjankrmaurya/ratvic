package com.ratvic.api.organisation;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.auth.UserAccount;
import com.ratvic.api.auth.UserAccountRepository;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/organisation")
public class OrganisationController {
    private final OrganisationRepository organisations;
    private final MembershipRepository memberships;
    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public OrganisationController(OrganisationRepository organisations, MembershipRepository memberships,
                                  UserAccountRepository users, PasswordEncoder passwordEncoder, AuditService audit) {
        this.organisations = organisations;
        this.memberships = memberships;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.audit = audit;
    }

    public record MemberView(UUID id, UUID userId, String email, String fullName, String role, String status, boolean you) {}

    public record InviteRequest(String email, String fullName, String role) {}

    public record RoleChangeRequest(String role) {}

    public record OrganisationView(UUID id, String name, String slug, String planCode, String status) {}

    @GetMapping
    public OrganisationView organisation() {
        UUID orgId = TenantContext.require();
        Organisation org = organisations.findById(orgId).orElseThrow(() -> ApiException.notFound("Organisation"));
        return new OrganisationView(org.getId(), org.getName(), org.getSlug(), org.getPlanCode(), org.getStatus().name());
    }

    @PatchMapping
    @Transactional
    public OrganisationView update(@RequestBody Map<String, String> body) {
        CurrentUser.requireAdmin();
        UUID orgId = TenantContext.require();
        Organisation org = organisations.findById(orgId).orElseThrow(() -> ApiException.notFound("Organisation"));
        if (body.get("name") != null && !body.get("name").isBlank()) org.setName(body.get("name").trim());
        audit.recordCurrent("organisation.updated", "organisation", orgId, org.getName());
        return new OrganisationView(org.getId(), org.getName(), org.getSlug(), org.getPlanCode(), org.getStatus().name());
    }

    @GetMapping("/members")
    public List<MemberView> members() {
        UUID orgId = TenantContext.require();
        AppUserPrincipal principal = CurrentUser.require();
        return memberships.findByOrgIdOrderByCreatedAtAsc(orgId).stream()
                .map(m -> new MemberView(m.getId(), m.getUserId(), m.getEmail(), m.getFullName(),
                        m.getRole().name(), m.getStatus().name(), m.getUserId().equals(principal.userId())))
                .toList();
    }

    /** Invitations create the membership record immediately; the invite email is delivered separately. */
    @PostMapping("/members")
    @Transactional
    public ResponseEntity<MemberView> invite(@RequestBody InviteRequest body) {
        CurrentUser.requireAdmin();
        UUID orgId = TenantContext.require();
        if (body.email() == null || !body.email().contains("@")) {
            throw ApiException.badRequest("invalid_email", "A valid email address is required");
        }
        Role role = body.role() == null ? Role.ANALYST : Role.valueOf(body.role());
        if (role == Role.OWNER) throw ApiException.forbidden("Ownership cannot be granted by invitation");

        if (memberships.findByOrgIdAndEmailIgnoreCase(orgId, body.email()).isPresent()) {
            throw ApiException.conflict("already_member", "That person is already a member of this organisation");
        }
        UserAccount user = users.findByEmailIgnoreCase(body.email()).orElseGet(() -> {
            UserAccount fresh = new UserAccount();
            fresh.setEmail(body.email().trim().toLowerCase());
            fresh.setFullName(body.fullName() == null ? body.email() : body.fullName());
            // A random, unusable password: the invitee sets their own via the reset flow.
            fresh.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            fresh.setEnabled(false);
            return users.save(fresh);
        });

        Membership membership = new Membership();
        membership.setOrgId(orgId);
        membership.setUserId(user.getId());
        membership.setEmail(user.getEmail());
        membership.setFullName(user.getFullName());
        membership.setRole(role);
        membership.setStatus(MembershipStatus.INVITED);
        Membership saved = memberships.save(membership);
        audit.recordCurrent("membership.invited", "membership", saved.getId(), user.getEmail() + " as " + role);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new MemberView(saved.getId(), saved.getUserId(), saved.getEmail(), saved.getFullName(),
                        saved.getRole().name(), saved.getStatus().name(), false));
    }

    @PatchMapping("/members/{id}/role")
    @Transactional
    public MemberView changeRole(@PathVariable UUID id, @RequestBody RoleChangeRequest body) {
        AppUserPrincipal principal = CurrentUser.require();
        if (!principal.isAdmin()) throw ApiException.forbidden("Administrator role required");
        UUID orgId = TenantContext.require();
        Membership membership = memberships.findById(id)
                .filter(m -> m.getOrgId().equals(orgId))
                .orElseThrow(() -> ApiException.notFound("Membership"));
        Role next = Role.valueOf(body.role());
        if (next == Role.OWNER) throw ApiException.forbidden("Ownership transfer requires a dedicated flow");
        if (membership.getUserId().equals(principal.userId())) {
            throw ApiException.forbidden("You cannot change your own role");
        }
        // The last owner cannot be demoted: an organisation without an owner is unrecoverable.
        if (membership.getRole() == Role.OWNER && memberships.countByOrgIdAndRole(orgId, Role.OWNER) <= 1) {
            throw ApiException.conflict("last_owner", "This is the last owner; promote another owner first");
        }
        membership.setRole(next);
        audit.recordCurrent("membership.role_changed", "membership", id, "role=" + next);
        return new MemberView(membership.getId(), membership.getUserId(), membership.getEmail(),
                membership.getFullName(), membership.getRole().name(), membership.getStatus().name(), false);
    }

    @DeleteMapping("/members/{id}")
    @Transactional
    public ResponseEntity<Void> remove(@PathVariable UUID id) {
        AppUserPrincipal principal = CurrentUser.require();
        if (!principal.isAdmin()) throw ApiException.forbidden("Administrator role required");
        UUID orgId = TenantContext.require();
        Membership membership = memberships.findById(id)
                .filter(m -> m.getOrgId().equals(orgId))
                .orElseThrow(() -> ApiException.notFound("Membership"));
        if (membership.getUserId().equals(principal.userId())) {
            throw ApiException.forbidden("You cannot remove your own membership");
        }
        membership.setStatus(MembershipStatus.DISABLED);
        audit.recordCurrent("membership.disabled", "membership", id, membership.getEmail());
        return ResponseEntity.noContent().build();
    }
}
