package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "invoices", uniqueConstraints = @UniqueConstraint(columnNames = {"org_id", "reference"}))
@Getter
@Setter
public class Invoice extends TenantEntity {
    @Column(nullable = false)
    private String reference;

    @Column(name = "vendor_id", nullable = false)
    private UUID vendorId;

    @Column(name = "purchase_order_id")
    private UUID purchaseOrderId;

    @Column(name = "document_id")
    private UUID documentId;

    @Column(nullable = false)
    private String currency = "INR";

    @Column(name = "stated_total", nullable = false, precision = 18, scale = 2)
    private BigDecimal statedTotal = BigDecimal.ZERO;

    @Column(name = "stated_tax", nullable = false, precision = 18, scale = 2)
    private BigDecimal statedTax = BigDecimal.ZERO;

    @Column(name = "extraction_confidence", nullable = false, precision = 4, scale = 3)
    private BigDecimal extractionConfidence = BigDecimal.ONE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DocumentStatus status = DocumentStatus.OPEN;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt = Instant.now();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    private List<InvoiceLine> lines = new ArrayList<>();

    public BigDecimal computedTotal() {
        return lines.stream().map(InvoiceLine::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
