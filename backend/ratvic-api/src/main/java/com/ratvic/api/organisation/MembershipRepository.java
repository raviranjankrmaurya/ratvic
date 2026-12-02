package com.ratvic.api.organisation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Every finder is tenant-scoped by signature: there is no method that can read a
 * membership without naming the organisation. Row-level security in PostgreSQL is
 * the second control behind this.
 */
public interface MembershipRepository extends JpaRepository<Membership, UUID> {
    List<Membership> findByOrgIdOrderByCreatedAtAsc(UUID orgId);
    Optional<Membership> findByOrgIdAndUserId(UUID orgId, UUID userId);
    Optional<Membership> findByOrgIdAndEmailIgnoreCase(UUID orgId, String email);
    Optional<Membership> findFirstByUserIdAndStatus(UUID userId, MembershipStatus status);
    long countByOrgIdAndRole(UUID orgId, Role role);
}
