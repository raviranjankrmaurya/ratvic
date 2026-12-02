package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Immutable outcome of one matching run, including the rule version that produced it. */
@Entity
@Table(name = "match_records")
@Getter
@Setter
public class MatchRecord extends TenantEntity {
    @Column(name = "invoice_id", nullable = false)
    private UUID invoiceId;

    @Column(name = "purchase_order_id", nullable = false)
    private UUID purchaseOrderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MatchOutcome outcome;

    @Column(name = "reason_codes", nullable = false, length = 1000)
    private String reasonCodes;

    @Column(name = "invoice_total", nullable = false, precision = 18, scale = 2)
    private BigDecimal invoiceTotal;

    @Column(name = "expected_total", nullable = false, precision = 18, scale = 2)
    private BigDecimal expectedTotal;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal variance;

    @Column(nullable = false, length = 500)
    private String summary;

    /** Hash of the tolerance policy used, so a historical decision can be replayed. */
    @Column(name = "rule_version", nullable = false, length = 64)
    private String ruleVersion;

    @Column(name = "evaluated_at", nullable = false)
    private Instant evaluatedAt = Instant.now();
}
