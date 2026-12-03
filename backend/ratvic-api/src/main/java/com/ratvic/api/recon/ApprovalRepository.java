package com.ratvic.api.recon;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ApprovalRepository extends JpaRepository<ApprovalRequest, UUID> {
    Optional<ApprovalRequest> findByIdAndOrgId(UUID id, UUID orgId);
    Optional<ApprovalRequest> findFirstByOrgIdAndInvoiceIdOrderByCreatedAtDesc(UUID orgId, UUID invoiceId);
    Page<ApprovalRequest> findByOrgIdAndStatusOrderByCreatedAtAsc(UUID orgId, ApprovalStatus status, Pageable pageable);
    Page<ApprovalRequest> findByOrgIdOrderByCreatedAtAsc(UUID orgId, Pageable pageable);
    long countByOrgIdAndStatus(UUID orgId, ApprovalStatus status);
}
