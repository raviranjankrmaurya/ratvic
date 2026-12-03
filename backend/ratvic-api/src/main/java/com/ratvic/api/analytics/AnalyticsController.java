package com.ratvic.api.analytics;

import com.ratvic.api.audit.AuditLogRepository;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.recon.*;
import com.ratvic.api.recon.ApprovalRepository;
import com.ratvic.api.recon.ExceptionRepository;
import com.ratvic.api.recon.InvoiceRepository;
import com.ratvic.api.recon.MatchRecordRepository;
import com.ratvic.api.recon.PurchaseOrderRepository;
import com.ratvic.api.recon.ToleranceRepository;
import com.ratvic.api.recon.VendorRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Operational analytics. Every figure is computed from stored rows for the caller's
 * organisation — there is no seeded dashboard data anywhere in this service.
 */
@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {
    private final InvoiceRepository invoices;
    private final ExceptionRepository exceptions;
    private final ApprovalRepository approvals;
    private final AuditLogRepository auditLogs;

    public AnalyticsController(InvoiceRepository invoices, ExceptionRepository exceptions,
                               ApprovalRepository approvals, AuditLogRepository auditLogs) {
        this.invoices = invoices;
        this.exceptions = exceptions;
        this.approvals = approvals;
        this.auditLogs = auditLogs;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        UUID orgId = TenantContext.require();
        Map<String, Long> invoicesByStatus = new LinkedHashMap<>();
        for (DocumentStatus status : DocumentStatus.values()) {
            invoicesByStatus.put(status.name(), (long) invoices.findByOrgIdAndStatusOrderByReceivedAtDesc(
                    orgId, status, org.springframework.data.domain.PageRequest.of(0, 1)).getTotalElements());
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("invoicesByStatus", invoicesByStatus);
        result.put("openExceptions", exceptions.countByOrgIdAndStatus(orgId, ExceptionStatus.OPEN));
        result.put("pendingApprovals", approvals.countByOrgIdAndStatus(orgId, ApprovalStatus.PENDING));
        result.put("auditEvents", auditLogs.countByOrgId(orgId));
        result.put("generatedAt", Instant.now().truncatedTo(ChronoUnit.SECONDS));
        result.put("note", "Computed from stored records for this organisation only.");
        return result;
    }
}
