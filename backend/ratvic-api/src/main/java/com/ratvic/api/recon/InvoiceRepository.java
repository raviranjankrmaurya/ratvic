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

public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    Optional<Invoice> findByIdAndOrgId(UUID id, UUID orgId);
    Optional<Invoice> findByOrgIdAndReference(UUID orgId, String reference);
    Page<Invoice> findByOrgIdOrderByReceivedAtDesc(UUID orgId, Pageable pageable);
    Page<Invoice> findByOrgIdAndStatusOrderByReceivedAtDesc(UUID orgId, DocumentStatus status, Pageable pageable);

    @Query("""
           select count(i) from Invoice i
           where i.orgId = :orgId and i.vendorId = :vendorId
             and i.reference = :reference and i.statedTotal = :amount
           """)
    long countDuplicates(@Param("orgId") UUID orgId, @Param("vendorId") UUID vendorId,
                         @Param("reference") String reference, @Param("amount") BigDecimal amount);
}
