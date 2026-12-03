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

public interface ExceptionRepository extends JpaRepository<ExceptionItem, UUID> {
    Optional<ExceptionItem> findByIdAndOrgId(UUID id, UUID orgId);
    Page<ExceptionItem> findByOrgIdAndStatusOrderByCreatedAtAsc(UUID orgId, ExceptionStatus status, Pageable pageable);
    Page<ExceptionItem> findByOrgIdOrderByCreatedAtAsc(UUID orgId, Pageable pageable);
    long countByOrgIdAndStatus(UUID orgId, ExceptionStatus status);
    List<ExceptionItem> findByOrgIdAndInvoiceId(UUID orgId, UUID invoiceId);
}
