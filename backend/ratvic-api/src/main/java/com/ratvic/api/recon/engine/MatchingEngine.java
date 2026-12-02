package com.ratvic.api.recon.engine;

import com.ratvic.api.recon.engine.MatchModels.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Deterministic three-way match.
 *
 * <p>This class never calls a language model. Given the same purchase order, invoice,
 * receipt and tolerance policy it always produces the same result — which is what makes
 * it testable and defensible in an audit. Extraction is probabilistic; matching is not.
 */
public final class MatchingEngine {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal CENTS = new BigDecimal("0.01");

    public MatchResult match(PurchaseOrder po, Invoice invoice, Receipt receipt, TolerancePolicy policy) {
        Objects.requireNonNull(po, "purchase order is required");
        Objects.requireNonNull(invoice, "invoice is required");
        TolerancePolicy tolerances = policy == null ? TolerancePolicy.defaults() : policy;

        List<ReasonCode> documentReasons = new ArrayList<>();
        Map<String, PurchaseOrderLine> poByItem = indexByItem(po.lines());
        Map<String, BigDecimal> received = receipt == null ? Map.of() : receipt.receivedByItem();

        List<LineMatch> lineMatches = new ArrayList<>();
        List<InvoiceLine> sortedInvoiceLines = invoice.lines().stream()
                .sorted(Comparator.comparing(InvoiceLine::itemCode, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(InvoiceLine::lineRef, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        BigDecimal invoiceSum = BigDecimal.ZERO;

        for (InvoiceLine line : sortedInvoiceLines) {
            List<ReasonCode> reasons = new ArrayList<>();
            BigDecimal lineTotal = line.lineTotal() == null ? multiply(line.quantity(), line.unitPrice()) : line.lineTotal();
            invoiceSum = invoiceSum.add(lineTotal);

            PurchaseOrderLine poLine = poByItem.get(normalise(line.itemCode()));
            if (poLine == null) {
                reasons.add(ReasonCode.ITEM_NOT_ON_PO);
                lineMatches.add(new LineMatch(line.lineRef(), line.itemCode(), Status.EXCEPTION, List.copyOf(reasons), lineTotal));
                continue;
            }

            // 1. Line arithmetic — the cheapest check, and the first thing bad extraction breaks.
            BigDecimal computed = multiply(line.quantity(), line.unitPrice());
            if (line.lineTotal() != null && line.lineTotal().subtract(computed).abs().compareTo(CENTS) > 0) {
                reasons.add(ReasonCode.LINE_ARITHMETIC_MISMATCH);
            }

            // 2. Quantity against the receipt (or the ordered quantity when policy does not require a receipt).
            BigDecimal quantityToCompare = tolerances.requireReceipt()
                    ? received.get(normalise(line.itemCode()))
                    : poLine.orderedQuantity();
            if (tolerances.requireReceipt() && quantityToCompare == null) {
                reasons.add(ReasonCode.MISSING_RECEIPT);
            } else if (quantityToCompare != null) {
                BigDecimal quantityDelta = line.quantity().subtract(quantityToCompare).abs();
                if (quantityDelta.compareTo(tolerances.quantityToleranceUnits()) > 0) {
                    reasons.add(ReasonCode.QUANTITY_VARIANCE);
                }
            }

            // 3. Price against the purchase order, expressed as a percentage.
            if (line.unitPrice() != null && poLine.unitPrice() != null && poLine.unitPrice().signum() > 0) {
                BigDecimal pct = line.unitPrice().subtract(poLine.unitPrice())
                        .abs()
                        .divide(poLine.unitPrice(), 6, RoundingMode.HALF_UP)
                        .multiply(HUNDRED);
                if (pct.compareTo(tolerances.priceTolerancePct()) > 0) {
                    reasons.add(ReasonCode.PRICE_VARIANCE);
                }
            }

            // 4. Extraction confidence — uncertain numbers are reviewed, not trusted.
            BigDecimal confidence = line.confidence() == null ? BigDecimal.ONE : line.confidence();
            if (confidence.compareTo(tolerances.minConfidence()) < 0) {
                reasons.add(ReasonCode.LOW_EXTRACTION_CONFIDENCE);
            }

            BigDecimal variance = lineTotal.subtract(multiply(poLine.orderedQuantity(), poLine.unitPrice())).abs();
            Status status = reasons.isEmpty() ? Status.MATCHED
                    : reasons.size() == 1 && reasons.contains(ReasonCode.LOW_EXTRACTION_CONFIDENCE) ? Status.REVIEW
                    : Status.EXCEPTION;
            lineMatches.add(new LineMatch(line.lineRef(), line.itemCode(), status, List.copyOf(reasons), scale(variance)));
        }

        // 5. Document-level checks.
        BigDecimal expectedTotal = po.lines().stream()
                .map(l -> multiply(l.orderedQuantity(), l.unitPrice()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal statedTotal = invoice.statedTotal() == null ? invoiceSum : invoice.statedTotal();

        if (statedTotal.subtract(invoiceSum).abs().compareTo(CENTS) > 0) {
            documentReasons.add(ReasonCode.TOTAL_MISMATCH);
        }
        if (po.taxAmount() != null && invoice.statedTax() != null
                && invoice.statedTax().subtract(po.taxAmount()).abs().compareTo(tolerances.amountTolerance()) > 0) {
            documentReasons.add(ReasonCode.TAX_VARIANCE);
        }
        if (invoice.extractionConfidence() != null
                && invoice.extractionConfidence().compareTo(tolerances.minConfidence()) < 0) {
            documentReasons.add(ReasonCode.LOW_EXTRACTION_CONFIDENCE);
        }

        boolean anyException = lineMatches.stream().anyMatch(l -> l.status() == Status.EXCEPTION);
        boolean anyReview = lineMatches.stream().anyMatch(l -> l.status() == Status.REVIEW);
        Status overall = !documentReasons.isEmpty() || anyException ? Status.EXCEPTION
                : anyReview ? Status.REVIEW
                : Status.MATCHED;

        List<ReasonCode> allReasons = new ArrayList<>(documentReasons);
        lineMatches.forEach(l -> l.reasons().forEach(r -> { if (!allReasons.contains(r)) allReasons.add(r); }));

        BigDecimal variance = scale(invoiceSum.subtract(expectedTotal));

        return new MatchResult(overall, List.copyOf(lineMatches), List.copyOf(allReasons),
                scale(invoiceSum), scale(expectedTotal), variance, summarise(overall, allReasons, variance));
    }

    private static String summarise(Status status, List<ReasonCode> reasons, BigDecimal variance) {
        if (status == Status.MATCHED) {
            return "All lines matched within tolerance. Variance " + variance.toPlainString() + ".";
        }
        return reasons.size() + " reason code(s) raised; variance " + variance.toPlainString() + ".";
    }

    private static Map<String, PurchaseOrderLine> indexByItem(List<PurchaseOrderLine> lines) {
        Map<String, PurchaseOrderLine> map = new HashMap<>();
        for (PurchaseOrderLine line : lines) map.putIfAbsent(normalise(line.itemCode()), line);
        return map;
    }

    private static String normalise(String value) { return value == null ? "" : value.trim().toUpperCase(Locale.ROOT); }

    private static BigDecimal multiply(BigDecimal a, BigDecimal b) {
        if (a == null || b == null) return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return a.multiply(b).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal scale(BigDecimal value) {
        return value == null ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP) : value.setScale(2, RoundingMode.HALF_UP);
    }
}
