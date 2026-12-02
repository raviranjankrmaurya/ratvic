package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exceptions")
@Getter
@Setter
public class ExceptionItem extends TenantEntity {
    @Column(name = "invoice_id", nullable = false)
    private UUID invoiceId;

    @Column(name = "match_record_id", nullable = false)
    private UUID matchRecordId;

    @Column(name = "reason_code", nullable = false)
    private String reasonCode;

    @Column(nullable = false, length = 500)
    private String detail;

    @Column(name = "amount_at_risk", nullable = false, precision = 18, scale = 2)
    private BigDecimal amountAtRisk = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ExceptionStatus status = ExceptionStatus.OPEN;

    @Column(name = "assigned_to")
    private UUID assignedTo;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "resolution_note", length = 1000)
    private String resolutionNote;
}
