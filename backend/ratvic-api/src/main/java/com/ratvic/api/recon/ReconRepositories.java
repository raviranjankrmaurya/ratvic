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

/**
 * All finders are organisation-scoped. There is no findAll() usage in this module:
 * a query that forgets the tenant cannot be written by accident.
 */
public interface ReconRepositories {

    interface VendorRepository extends JpaRepository<Vendor, UUID> {
        List<Vendor> findByOrgIdOrderByNameAsc(UUID orgId);
        Optional<Vendor> findByOrgIdAndCode(UUID orgId, String code);
        Optional<Vendor> findByIdAndOrgId(UUID id, UUID orgId);
    }

    interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, UUID> {
        Optional<PurchaseOrder> findByIdAndOrgId(UUID id, UUID orgId);
        Optional<PurchaseOrder> findByOrgIdAndReference(UUID orgId, String reference);
        Page<PurchaseOrder> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    }

    interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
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

    interface MatchRecordRepository extends JpaRepository<MatchRecord, UUID> {
        Optional<MatchRecord> findFirstByOrgIdAndInvoiceIdOrderByEvaluatedAtDesc(UUID orgId, UUID invoiceId);
        List<MatchRecord> findByOrgIdAndInvoiceIdOrderByEvaluatedAtDesc(UUID orgId, UUID invoiceId);
    }

    interface ExceptionRepository extends JpaRepository<ExceptionItem, UUID> {
        Optional<ExceptionItem> findByIdAndOrgId(UUID id, UUID orgId);
        Page<ExceptionItem> findByOrgIdAndStatusOrderByCreatedAtAsc(UUID orgId, ExceptionStatus status, Pageable pageable);
        Page<ExceptionItem> findByOrgIdOrderByCreatedAtAsc(UUID orgId, Pageable pageable);
        long countByOrgIdAndStatus(UUID orgId, ExceptionStatus status);
        List<ExceptionItem> findByOrgIdAndInvoiceId(UUID orgId, UUID invoiceId);
    }

    interface ApprovalRepository extends JpaRepository<ApprovalRequest, UUID> {
        Optional<ApprovalRequest> findByIdAndOrgId(UUID id, UUID orgId);
        Optional<ApprovalRequest> findFirstByOrgIdAndInvoiceIdOrderByCreatedAtDesc(UUID orgId, UUID invoiceId);
        Page<ApprovalRequest> findByOrgIdAndStatusOrderByCreatedAtAsc(UUID orgId, ApprovalStatus status, Pageable pageable);
        Page<ApprovalRequest> findByOrgIdOrderByCreatedAtAsc(UUID orgId, Pageable pageable);
        long countByOrgIdAndStatus(UUID orgId, ApprovalStatus status);
    }

    interface ToleranceRepository extends JpaRepository<ToleranceSettings, UUID> {
        Optional<ToleranceSettings> findFirstByOrgIdOrderByVersionDesc(UUID orgId);
    }
}
