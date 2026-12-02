package com.ratvic.api.recon;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Entity
@Table(name = "invoice_lines")
@Getter
@Setter
public class InvoiceLine {
    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "line_ref", nullable = false)
    private String lineRef;

    @Column(name = "item_code", nullable = false)
    private String itemCode;

    @Column(nullable = false, precision = 18, scale = 4)
    private BigDecimal quantity;

    @Column(name = "unit_price", nullable = false, precision = 18, scale = 4)
    private BigDecimal unitPrice;

    @Column(name = "line_total", nullable = false, precision = 18, scale = 2)
    private BigDecimal lineTotal;

    @Column(nullable = false, precision = 4, scale = 3)
    private BigDecimal confidence = BigDecimal.ONE;

    public BigDecimal lineTotal() {
        return lineTotal == null
                ? quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP)
                : lineTotal;
    }
}
