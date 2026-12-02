package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crm_proposals")
@Getter
@Setter
public class Proposal extends TenantEntity {
    @Column(name = "deal_id", nullable = false)
    private UUID dealId;
    @Column(nullable = false)
    private String title;
    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal amount;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProposalStatus status = ProposalStatus.DRAFT;
    @Column(name = "sent_at")
    private Instant sentAt;
    @Column(name = "decided_at")
    private Instant decidedAt;
}
