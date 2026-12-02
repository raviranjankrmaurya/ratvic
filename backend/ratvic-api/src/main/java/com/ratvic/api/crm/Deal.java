package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "crm_deals")
@Getter
@Setter
public class Deal extends TenantEntity {
    @Column(nullable = false)
    private String title;
    @Column(name = "company_id")
    private UUID companyId;
    @Column(name = "primary_contact_id")
    private UUID primaryContactId;
    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal value = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DealStage stage = DealStage.DISCOVERY;
    @Column(name = "probability", nullable = false)
    private int probability = 20;
    @Column(name = "expected_close")
    private LocalDate expectedClose;
    @Column(name = "owner_user_id")
    private UUID ownerUserId;

    /** Stage changes recompute probability deterministically rather than by feel. */
    public void moveTo(DealStage next) {
        this.stage = next;
        this.probability = switch (next) {
            case DISCOVERY -> 20;
            case QUALIFICATION -> 35;
            case PROPOSAL -> 55;
            case NEGOTIATION -> 75;
            case WON -> 100;
            case LOST -> 0;
        };
    }
}
