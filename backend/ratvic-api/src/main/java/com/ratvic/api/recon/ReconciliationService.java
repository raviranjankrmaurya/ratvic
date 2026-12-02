package com.ratvic.api.recon;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.recon.ReconDtos.*;
import com.ratvic.api.recon.ReconRepositories.*;
import com.ratvic.api.recon.engine.MatchModels;
import com.ratvic.api.recon.engine.MatchingEngine;
import com.ratvic.api.recon.engine.ReasonCode;
import com.ratvic.api.security.AppUserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Orchestrates the reconciliation workflow. Business rules live here and in the
 * matching engine; nothing in this class asks a model whether an invoice is payable.
 */
@Service
public class ReconciliationService {

    private final PurchaseOrderRepository purchaseOrders;
    private final InvoiceRepository invoices;
    private final MatchRecordRepository matches;
    private final ExceptionRepository exceptions;
    private final ApprovalRepository approvals;
    private final ToleranceRepository tolerances;
    private final VendorRepository vendors;
    private final MatchingEngine engine;
    private final AuditService audit;

    public ReconciliationService(PurchaseOrderRepository purchaseOrders, InvoiceRepository invoices,
                                 MatchRecordRepository matches, ExceptionRepository exceptions,
                                 ApprovalRepository approvals, ToleranceRepository tolerances,
                                 VendorRepository vendors, MatchingEngine engine, AuditService audit) {
        this.purchaseOrders = purchaseOrders;
        this.invoices = invoices;
        this.matches = matches;
        this.exceptions = exceptions;
        this.approvals = approvals;
        this.tolerances = tolerances;
        this.vendors = vendors;
        this.engine = engine;
        this.audit = audit;
    }

    /* --------------------------------------------------------------- orders */

    @Transactional
    public PurchaseOrder createPurchaseOrder(PurchaseOrderRequest request) {
        UUID orgId = TenantContext.require();
        vendors.findByIdAndOrgId(request.vendorId(), orgId)
                .orElseThrow(() -> ApiException.badRequest("vendor_unknown", "Vendor is not in this organisation"));

        PurchaseOrder po = new PurchaseOrder();
        po.setOrgId(orgId);
        po.setReference(request.reference().trim());
        po.setVendorId(request.vendorId());
        po.setTaxAmount(request.taxAmount());
        po.setLines(request.lines().stream().map(l -> {
            PurchaseOrderLine line = new PurchaseOrderLine();
            line.setLineRef(l.lineRef());
            line.setItemCode(l.itemCode());
            line.setQuantity(l.quantity());
            line.setUnitPrice(l.unitPrice());
            line.setUnit(l.unit() == null ? "EA" : l.unit());
            return line;
        }).toList());
        PurchaseOrder saved = purchaseOrders.save(po);
        audit.recordCurrent("po.created", "purchase_order", saved.getId(), "PO " + saved.getReference());
        return saved;
    }

    public PageResponse<Map<String, Object>> listPurchaseOrders(int page, int size) {
        UUID orgId = TenantContext.require();
        var result = purchaseOrders.findByOrgIdOrderByCreatedAtDesc(orgId, PageRequest.of(Math.max(0, page), clamp(size)));
        return PageResponse.of(result, po -> Map.<String, Object>of(
                "id", po.getId(), "reference", po.getReference(), "total", po.total(),
                "status", po.getStatus().name(), "createdAt", po.getCreatedAt()));
    }

    /* -------------------------------------------------------------- invoices */

    /**
     * Ingests an invoice, runs the deterministic match and persists the outcome plus
     * one exception per reason code. Duplicate detection runs before matching.
     */
    @Transactional
    public InvoiceView ingestAndReconcile(InvoiceRequest request) {
        UUID orgId = TenantContext.require();
        Vendor vendor = vendors.findByIdAndOrgId(request.vendorId(), orgId)
                .orElseThrow(() -> ApiException.badRequest("vendor_unknown", "Vendor is not in this organisation"));
        PurchaseOrder po = purchaseOrders.findByIdAndOrgId(request.purchaseOrderId(), orgId)
                .orElseThrow(() -> ApiException.notFound("Purchase order"));

        if (invoices.countDuplicates(orgId, vendor.getId(), request.reference().trim(), request.statedTotal()) > 0) {
            throw ApiException.conflict("duplicate_invoice",
                    "An invoice with this vendor, reference and amount already exists");
        }

        Invoice invoice = new Invoice();
        invoice.setOrgId(orgId);
        invoice.setReference(request.reference().trim());
        invoice.setVendorId(vendor.getId());
        invoice.setPurchaseOrderId(po.getId());
        invoice.setDocumentId(request.documentId());
        invoice.setStatedTotal(request.statedTotal());
        invoice.setStatedTax(request.statedTax());
        invoice.setLines(request.lines().stream().map(l -> {
            InvoiceLine line = new InvoiceLine();
            line.setLineRef(l.lineRef());
            line.setItemCode(l.itemCode());
            line.setQuantity(l.quantity());
            line.setUnitPrice(l.unitPrice());
            line.setLineTotal(l.lineTotal());
            line.setConfidence(l.confidence() == null ? BigDecimal.ONE : l.confidence());
            return line;
        }).toList());

        BigDecimal minConfidence = invoice.getLines().stream()
                .map(InvoiceLine::getConfidence).min(Comparator.naturalOrder()).orElse(BigDecimal.ONE);
        invoice.setExtractionConfidence(minConfidence);
        Invoice saved = invoices.save(invoice);

        MatchRecord record = evaluate(saved, po, vendor);
        return toView(saved, vendor, po, record);
    }

    private MatchRecord evaluate(Invoice invoice, PurchaseOrder po, Vendor vendor) {
        UUID orgId = TenantContext.require();
        ToleranceSettings settings = tolerances.findFirstByOrgIdOrderByVersionDesc(orgId)
                .orElseGet(() -> {
                    ToleranceSettings fresh = new ToleranceSettings();
                    fresh.setOrgId(orgId);
                    return tolerances.save(fresh);
                });

        MatchModels.PurchaseOrder poModel = new MatchModels.PurchaseOrder(
                po.getReference(), vendor.getCode(), po.getCurrency(),
                po.getLines().stream().map(l -> new MatchModels.PurchaseOrderLine(
                        l.getLineRef(), l.getItemCode(), l.getQuantity(), l.getUnitPrice(), l.getUnit())).toList(),
                po.getTaxAmount());

        MatchModels.Invoice invoiceModel = new MatchModels.Invoice(
                invoice.getReference(), vendor.getCode(), invoice.getCurrency(),
                invoice.getLines().stream().map(l -> new MatchModels.InvoiceLine(
                        l.getLineRef(), l.getItemCode(), l.getQuantity(), l.getUnitPrice(),
                        l.getLineTotal(), l.getConfidence())).toList(),
                invoice.getStatedTotal(), invoice.getStatedTax(), invoice.getExtractionConfidence());

        Map<String, BigDecimal> received = po.getLines().stream()
                .collect(Collectors.toMap(l -> l.getItemCode().toUpperCase(Locale.ROOT),
                        PurchaseOrderLine::getReceivedQuantity, (a, b) -> a));

        MatchModels.TolerancePolicy policy = new MatchModels.TolerancePolicy(
                settings.getPriceTolerancePct(), settings.getQuantityToleranceUnits(), settings.isRequireReceipt(),
                settings.getAmountTolerance(), settings.getMinConfidence());

        MatchModels.MatchResult result = engine.match(poModel, invoiceModel, new MatchModels.Receipt(received), policy);

        MatchRecord record = new MatchRecord();
        record.setOrgId(orgId);
        record.setInvoiceId(invoice.getId());
        record.setPurchaseOrderId(po.getId());
        record.setOutcome(MatchOutcome.valueOf(result.status().name()));
        record.setReasonCodes(result.reasons().stream().map(Enum::name).collect(Collectors.joining(",")));
        record.setInvoiceTotal(result.invoiceTotal());
        record.setExpectedTotal(result.expectedTotal());
        record.setVariance(result.variance());
        record.setSummary(result.summary());
        record.setRuleVersion(hashPolicy(settings));
        MatchRecord savedRecord = matches.save(record);

        invoice.setStatus(result.status() == MatchModels.Status.MATCHED ? DocumentStatus.MATCHED : DocumentStatus.EXCEPTION);
        invoices.save(invoice);

        for (ReasonCode reason : result.reasons()) {
            ExceptionItem item = new ExceptionItem();
            item.setOrgId(orgId);
            item.setInvoiceId(invoice.getId());
            item.setMatchRecordId(savedRecord.getId());
            item.setReasonCode(reason.name());
            item.setDetail(reason.description());
            item.setAmountAtRisk(result.variance().abs());
            exceptions.save(item);
        }

        if (result.status() != MatchModels.Status.EXCEPTION) {
            ApprovalRequest approval = new ApprovalRequest();
            approval.setOrgId(orgId);
            approval.setInvoiceId(invoice.getId());
            approval.setMatchRecordId(savedRecord.getId());
            approval.setAmount(invoice.getStatedTotal());
            approval.setSecondApproverRequired(invoice.getStatedTotal().compareTo(settings.getSecondApproverAbove()) > 0);
            approval.setRuleVersion(savedRecord.getRuleVersion());
            approvals.save(approval);
        }

        audit.recordCurrent("invoice.reconciled", "invoice", invoice.getId(),
                "outcome=" + record.getOutcome() + " reasons=" + record.getReasonCodes() + " rule=" + record.getRuleVersion());
        return savedRecord;
    }

    /** Re-runs matching after a correction (for example, a reviewer fixing an extracted quantity). */
    @Transactional
    public InvoiceView rematch(UUID invoiceId) {
        UUID orgId = TenantContext.require();
        Invoice invoice = invoices.findByIdAndOrgId(invoiceId, orgId).orElseThrow(() -> ApiException.notFound("Invoice"));
        PurchaseOrder po = purchaseOrders.findByIdAndOrgId(invoice.getPurchaseOrderId(), orgId)
                .orElseThrow(() -> ApiException.notFound("Purchase order"));
        Vendor vendor = vendors.findByIdAndOrgId(invoice.getVendorId(), orgId).orElseThrow(() -> ApiException.notFound("Vendor"));
        exceptions.findByOrgIdAndInvoiceId(orgId, invoiceId).stream()
                .filter(e -> e.getStatus() == ExceptionStatus.OPEN)
                .forEach(e -> { e.setStatus(ExceptionStatus.DISMISSED); e.setResolutionNote("Superseded by re-match"); });
        MatchRecord record = evaluate(invoice, po, vendor);
        audit.recordCurrent("invoice.rematched", "invoice", invoiceId, "outcome=" + record.getOutcome());
        return toView(invoice, vendor, po, record);
    }

    public PageResponse<InvoiceView> listInvoices(int page, int size, DocumentStatus status) {
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), clamp(size));
        var result = status == null
                ? invoices.findByOrgIdOrderByReceivedAtDesc(orgId, pageable)
                : invoices.findByOrgIdAndStatusOrderByReceivedAtDesc(orgId, status, pageable);
        return PageResponse.of(result, inv -> {
            Vendor vendor = vendors.findByIdAndOrgId(inv.getVendorId(), orgId).orElse(null);
            PurchaseOrder po = inv.getPurchaseOrderId() == null ? null
                    : purchaseOrders.findByIdAndOrgId(inv.getPurchaseOrderId(), orgId).orElse(null);
            MatchRecord record = matches.findFirstByOrgIdAndInvoiceIdOrderByEvaluatedAtDesc(orgId, inv.getId()).orElse(null);
            return toView(inv, vendor, po, record);
        });
    }

    public InvoiceView getInvoice(UUID id) {
        UUID orgId = TenantContext.require();
        Invoice invoice = invoices.findByIdAndOrgId(id, orgId).orElseThrow(() -> ApiException.notFound("Invoice"));
        Vendor vendor = vendors.findByIdAndOrgId(invoice.getVendorId(), orgId).orElse(null);
        PurchaseOrder po = invoice.getPurchaseOrderId() == null ? null
                : purchaseOrders.findByIdAndOrgId(invoice.getPurchaseOrderId(), orgId).orElse(null);
        MatchRecord record = matches.findFirstByOrgIdAndInvoiceIdOrderByEvaluatedAtDesc(orgId, id).orElse(null);
        return toView(invoice, vendor, po, record);
    }

    /* ------------------------------------------------------------ exceptions */

    public PageResponse<ExceptionView> listExceptions(int page, int size, ExceptionStatus status) {
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), clamp(size));
        var result = status == null
                ? exceptions.findByOrgIdOrderByCreatedAtAsc(orgId, pageable)
                : exceptions.findByOrgIdAndStatusOrderByCreatedAtAsc(orgId, status, pageable);
        return PageResponse.of(result, e -> new ExceptionView(e.getId(), e.getInvoiceId(),
                invoices.findByIdAndOrgId(e.getInvoiceId(), orgId).map(Invoice::getReference).orElse("—"),
                e.getReasonCode(), e.getDetail(), e.getAmountAtRisk(), e.getStatus().name(), e.getCreatedAt(), e.getResolvedAt()));
    }

    @Transactional
    public void resolveException(UUID id, ResolveExceptionRequest request, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        ExceptionItem item = exceptions.findByIdAndOrgId(id, orgId).orElseThrow(() -> ApiException.notFound("Exception"));
        if (item.getStatus() == ExceptionStatus.RESOLVED || item.getStatus() == ExceptionStatus.DISMISSED) {
            throw ApiException.conflict("already_closed", "This exception is already closed");
        }
        item.setStatus("RESOLVE".equals(request.resolution()) ? ExceptionStatus.RESOLVED : ExceptionStatus.DISMISSED);
        item.setResolutionNote(request.note());
        item.setResolvedAt(Instant.now());
        item.setAssignedTo(principal.userId());
        audit.recordCurrent("exception." + item.getStatus().name().toLowerCase(Locale.ROOT), "exception", id, request.note());
    }

    /* ------------------------------------------------------------- approvals */

    public PageResponse<ApprovalView> listApprovals(int page, int size, ApprovalStatus status) {
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), clamp(size));
        var result = status == null
                ? approvals.findByOrgIdOrderByCreatedAtAsc(orgId, pageable)
                : approvals.findByOrgIdAndStatusOrderByCreatedAtAsc(orgId, status, pageable);
        return PageResponse.of(result, a -> new ApprovalView(a.getId(), a.getInvoiceId(),
                invoices.findByIdAndOrgId(a.getInvoiceId(), orgId).map(Invoice::getReference).orElse("—"),
                a.getAmount(), a.getStatus().name(), a.isSecondApproverRequired(), a.getDecidedBy(),
                a.getDecidedAt(), a.getCreatedAt()));
    }

    /**
     * Server-side approval. Requires the APPROVER role or above, enforces segregation of
     * duties (a requester cannot approve their own request) and requires a second,
     * different approver above the configured amount.
     */
    @Transactional
    public ApprovalView decide(UUID approvalId, DecisionRequest request, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        if (!principal.canApprove()) {
            throw ApiException.forbidden("Approving requires the APPROVER role or above");
        }
        ApprovalRequest approval = approvals.findByIdAndOrgId(approvalId, orgId)
                .orElseThrow(() -> ApiException.notFound("Approval request"));
        if (approval.getStatus() != ApprovalStatus.PENDING) {
            throw ApiException.conflict("already_decided", "This request has already been decided");
        }
        if (principal.userId().equals(approval.getRequestedBy())) {
            throw ApiException.forbidden("You cannot approve a request you raised");
        }

        if ("REJECT".equals(request.decision())) {
            approval.setStatus(ApprovalStatus.REJECTED);
            approval.setDecidedBy(principal.userId());
            approval.setDecidedAt(Instant.now());
            approval.setDecisionNote(request.comment());
            invoices.findByIdAndOrgId(approval.getInvoiceId(), orgId).ifPresent(inv -> inv.setStatus(DocumentStatus.REJECTED));
            audit.recordCurrent("approval.rejected", "approval", approvalId, request.comment());
            return toApprovalView(approval, orgId);
        }

        if (approval.isSecondApproverRequired()) {
            if (approval.getSecondApproverId() == null) {
                approval.setSecondApproverId(principal.userId());
                audit.recordCurrent("approval.first_approval", "approval", approvalId,
                        "Second approver required above " + approval.getAmount());
                return toApprovalView(approval, orgId);
            }
            if (approval.getSecondApproverId().equals(principal.userId())) {
                throw ApiException.forbidden("A second, different approver must confirm this amount");
            }
        }

        approval.setStatus(ApprovalStatus.APPROVED);
        approval.setDecidedBy(principal.userId());
        approval.setDecidedAt(Instant.now());
        approval.setDecisionNote(request.comment());
        invoices.findByIdAndOrgId(approval.getInvoiceId(), orgId).ifPresent(inv -> inv.setStatus(DocumentStatus.APPROVED));
        audit.recordCurrent("approval.approved", "approval", approvalId,
                "amount=" + approval.getAmount() + " (no payment instruction is generated by the platform)");
        return toApprovalView(approval, orgId);
    }

    /* ------------------------------------------------------------ tolerances */

    public ToleranceView getTolerances() {
        UUID orgId = TenantContext.require();
        ToleranceSettings settings = tolerances.findFirstByOrgIdOrderByVersionDesc(orgId).orElseGet(() -> {
            ToleranceSettings fresh = new ToleranceSettings();
            fresh.setOrgId(orgId);
            return tolerances.save(fresh);
        });
        return new ToleranceView(settings.getPriceTolerancePct(), settings.getQuantityToleranceUnits(),
                settings.isRequireReceipt(), settings.getAmountTolerance(), settings.getMinConfidence(),
                settings.getSecondApproverAbove(), settings.getVersion());
    }

    @Transactional
    public ToleranceView updateTolerances(ToleranceUpdateRequest request, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        if (!principal.isAdmin()) throw ApiException.forbidden("Only administrators can change tolerance policy");
        ToleranceSettings previous = tolerances.findFirstByOrgIdOrderByVersionDesc(orgId).orElseGet(() -> {
            ToleranceSettings fresh = new ToleranceSettings();
            fresh.setOrgId(orgId);
            return fresh;
        });
        ToleranceSettings next = new ToleranceSettings();
        next.setOrgId(orgId);
        next.setPriceTolerancePct(request.priceTolerancePct());
        next.setQuantityToleranceUnits(request.quantityToleranceUnits());
        next.setRequireReceipt(request.requireReceipt());
        next.setAmountTolerance(request.amountTolerance());
        next.setMinConfidence(request.minConfidence());
        next.setSecondApproverAbove(request.secondApproverAbove());
        next.setVersion(previous.getVersion() + 1);
        ToleranceSettings saved = tolerances.save(next);
        audit.recordCurrent("tolerance.updated", "tolerance_settings", saved.getId(),
                "version " + previous.getVersion() + " -> " + saved.getVersion());
        return new ToleranceView(saved.getPriceTolerancePct(), saved.getQuantityToleranceUnits(),
                saved.isRequireReceipt(), saved.getAmountTolerance(), saved.getMinConfidence(),
                saved.getSecondApproverAbove(), saved.getVersion());
    }

    /* ---------------------------------------------------------------- helpers */

    private ApprovalView toApprovalView(ApprovalRequest a, UUID orgId) {
        return new ApprovalView(a.getId(), a.getInvoiceId(),
                invoices.findByIdAndOrgId(a.getInvoiceId(), orgId).map(Invoice::getReference).orElse("—"),
                a.getAmount(), a.getStatus().name(), a.isSecondApproverRequired(), a.getDecidedBy(),
                a.getDecidedAt(), a.getCreatedAt());
    }

    private InvoiceView toView(Invoice invoice, Vendor vendor, PurchaseOrder po, MatchRecord record) {
        MatchView matchView = record == null ? null : new MatchView(record.getId(), record.getOutcome().name(),
                record.getReasonCodes().isBlank() ? List.of() : Arrays.asList(record.getReasonCodes().split(",")),
                record.getInvoiceTotal(), record.getExpectedTotal(), record.getVariance(), record.getSummary(),
                record.getRuleVersion(), record.getEvaluatedAt());
        return new InvoiceView(invoice.getId(), invoice.getReference(),
                vendor == null ? "Unknown vendor" : vendor.getName(),
                po == null ? "—" : po.getReference(),
                invoice.getStatedTotal(), invoice.getStatus(), invoice.getExtractionConfidence(),
                invoice.getReceivedAt(), matchView);
    }

    private static String hashPolicy(ToleranceSettings s) {
        String material = s.getPriceTolerancePct() + "|" + s.getQuantityToleranceUnits() + "|" + s.isRequireReceipt()
                + "|" + s.getAmountTolerance() + "|" + s.getMinConfidence() + "|v" + s.getVersion();
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(material.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest).substring(0, 32);
        } catch (Exception e) {
            return "v" + s.getVersion();
        }
    }

    private static int clamp(int size) { return Math.min(100, Math.max(1, size)); }
}
