package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * A human decision, recorded server-side. The platform never generates a payment
 * instruction; approval here means "the match is accepted", nothing more.
 */
@Entity
@Table(name = "approval_requests")
@Getter
@Setter
public class ApprovalRequest extends TenantEntity {
    @Column(name = "invoice_id", nullable = false)
    private UUID invoiceId;

    @Column(name = "match_record_id", nullable = false)
    private UUID matchRecordId;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApprovalStatus status = ApprovalStatus.PENDING;

    @Column(name = "requested_by")
    private UUID requestedBy;

    @Column(name = "decided_by")
    private UUID decidedBy;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decision_note", length = 1000)
    private String decisionNote;

    @Column(name = "second_approver_required", nullable = false)
    private boolean secondApproverRequired;

    @Column(name = "second_approver_id")
    private UUID secondApproverId;

    @Column(name = "rule_version", nullable = false, length = 64)
    private String ruleVersion = "v1";
}
