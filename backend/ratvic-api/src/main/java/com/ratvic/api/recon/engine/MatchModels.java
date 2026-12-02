package com.ratvic.api.recon.engine;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Value objects for the matching engine. Deliberately framework-free: the engine is
 * ordinary Java, unit-testable without Spring or a database.
 */
public final class MatchModels {
    private MatchModels() {}

    public enum Status { MATCHED, EXCEPTION, REVIEW }

    public record PurchaseOrderLine(String lineRef, String itemCode, BigDecimal orderedQuantity,
                                    BigDecimal unitPrice, String unit) {}

    public record PurchaseOrder(String reference, String vendorCode, String currency,
                                List<PurchaseOrderLine> lines, BigDecimal taxAmount) {}

    public record InvoiceLine(String lineRef, String itemCode, BigDecimal quantity, BigDecimal unitPrice,
                              BigDecimal lineTotal, BigDecimal confidence) {}

    public record Invoice(String reference, String vendorCode, String currency,
                          List<InvoiceLine> lines, BigDecimal statedTotal, BigDecimal statedTax,
                          BigDecimal extractionConfidence) {}

    /** Received quantity per item code; an absent entry means nothing was received. */
    public record Receipt(Map<String, BigDecimal> receivedByItem) {}

    public record TolerancePolicy(BigDecimal priceTolerancePct, BigDecimal quantityToleranceUnits,
                                  boolean requireReceipt, BigDecimal amountTolerance,
                                  BigDecimal minConfidence) {
        public static TolerancePolicy defaults() {
            return new TolerancePolicy(new BigDecimal("0.50"), BigDecimal.ZERO, true,
                    new BigDecimal("1.00"), new BigDecimal("0.75"));
        }
    }

    public record LineMatch(String invoiceLineRef, String itemCode, Status status,
                            List<ReasonCode> reasons, BigDecimal varianceAmount) {}

    public record MatchResult(Status status, List<LineMatch> lines, List<ReasonCode> reasons,
                              BigDecimal invoiceTotal, BigDecimal expectedTotal, BigDecimal variance,
                              String summary) {
        public boolean isMatched() { return status == Status.MATCHED; }
    }
}
