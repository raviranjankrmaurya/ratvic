package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LeadRepository extends JpaRepository<Lead, UUID> {
    Page<Lead> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Page<Lead> findByOrgIdAndStatusOrderByCreatedAtDesc(UUID orgId, LeadStatus status, Pageable pageable);
    Optional<Lead> findByIdAndOrgId(UUID id, UUID orgId);
    long countByOrgIdAndStatus(UUID orgId, LeadStatus status);
}
