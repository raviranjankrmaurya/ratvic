package com.ratvic.api.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Page<AuditLog> findByOrgIdAndActionContainingIgnoreCaseOrderByCreatedAtDesc(UUID orgId, String action, Pageable pageable);
    long countByOrgId(UUID orgId);
}
