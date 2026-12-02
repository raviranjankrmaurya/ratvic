package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "tolerance_settings")
@Getter
@Setter
public class ToleranceSettings extends TenantEntity {
    @Column(name = "price_tolerance_pct", nullable = false, precision = 6, scale = 3)
    private BigDecimal priceTolerancePct = new BigDecimal("0.500");

    @Column(name = "quantity_tolerance_units", nullable = false, precision = 12, scale = 4)
    private BigDecimal quantityToleranceUnits = BigDecimal.ZERO;

    @Column(name = "require_receipt", nullable = false)
    private boolean requireReceipt = true;

    @Column(name = "amount_tolerance", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountTolerance = new BigDecimal("1.00");

    @Column(name = "min_confidence", nullable = false, precision = 4, scale = 3)
    private BigDecimal minConfidence = new BigDecimal("0.750");

    @Column(name = "second_approver_above", nullable = false, precision = 18, scale = 2)
    private BigDecimal secondApproverAbove = new BigDecimal("500000.00");

    @Column(name = "version", nullable = false)
    private int version = 1;
}
