package com.ratvic.api.recon;

import com.ratvic.api.recon.engine.MatchingEngine;
import com.ratvic.api.recon.engine.ReasonCode;
// Explicit single-type imports: this test lives in com.ratvic.api.recon, whose JPA entities
// are also called Invoice, InvoiceLine, PurchaseOrder and PurchaseOrderLine. A wildcard
// import of MatchModels.* would lose to those same-package types.
import com.ratvic.api.recon.engine.MatchModels.Invoice;
import com.ratvic.api.recon.engine.MatchModels.InvoiceLine;
import com.ratvic.api.recon.engine.MatchModels.MatchResult;
import com.ratvic.api.recon.engine.MatchModels.PurchaseOrder;
import com.ratvic.api.recon.engine.MatchModels.PurchaseOrderLine;
import com.ratvic.api.recon.engine.MatchModels.Receipt;
import com.ratvic.api.recon.engine.MatchModels.Status;
import com.ratvic.api.recon.engine.MatchModels.TolerancePolicy;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The matching engine is the one place in the platform where a wrong answer moves
 * money. These tests are the contract: tolerance behaviour, arithmetic checking,
 * determinism and the guarantee that a low-confidence extraction is reviewed rather
 * than trusted.
 */
class MatchingEngineTest {

    private final MatchingEngine engine = new MatchingEngine();
    private final TolerancePolicy policy = new TolerancePolicy(
            new BigDecimal("0.50"), BigDecimal.ZERO, true, new BigDecimal("1.00"), new BigDecimal("0.75"));

    private PurchaseOrder purchaseOrder() {
        return new PurchaseOrder("PO-24118", "V-100", "INR", List.of(
                new PurchaseOrderLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), "EA"),
                new PurchaseOrderLine("2", "SKU-200", new BigDecimal("40"), new BigDecimal("250.50"), "EA"),
                new PurchaseOrderLine("3", "SKU-300", new BigDecimal("10"), new BigDecimal("9800.00"), "EA")),
                new BigDecimal("54000.00"));
    }

    private Receipt fullReceipt() {
        return new Receipt(Map.of("SKU-100", new BigDecimal("120"),
                "SKU-200", new BigDecimal("40"), "SKU-300", new BigDecimal("10")));
    }

    @Test
    @DisplayName("a clean invoice matches with zero variance")
    void cleanInvoiceMatches() {
        Invoice invoice = new Invoice("INV-1", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("144000.00"), new BigDecimal("0.98")),
                new InvoiceLine("2", "SKU-200", new BigDecimal("40"), new BigDecimal("250.50"), new BigDecimal("10020.00"), new BigDecimal("0.97")),
                new InvoiceLine("3", "SKU-300", new BigDecimal("10"), new BigDecimal("9800.00"), new BigDecimal("98000.00"), new BigDecimal("0.96"))),
                new BigDecimal("252020.00"), new BigDecimal("54000.00"), new BigDecimal("0.97"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.status()).isEqualTo(Status.MATCHED);
        assertThat(result.reasons()).isEmpty();
        assertThat(result.variance()).isEqualByComparingTo("0.00");
    }

    @Test
    @DisplayName("billed quantity above the receipt raises QUANTITY_VARIANCE")
    void quantityVarianceDetected() {
        Invoice invoice = new Invoice("INV-2", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("123"), new BigDecimal("1200.00"), new BigDecimal("147600.00"), new BigDecimal("0.98"))),
                new BigDecimal("147600.00"), new BigDecimal("54000.00"), new BigDecimal("0.98"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.reasons()).contains(ReasonCode.QUANTITY_VARIANCE);
        assertThat(result.status()).isEqualTo(Status.EXCEPTION);
    }

    @Test
    @DisplayName("a price difference inside tolerance is accepted")
    void priceWithinToleranceAccepted() {
        Invoice invoice = new Invoice("INV-3", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1204.80"), new BigDecimal("144576.00"), new BigDecimal("0.98"))),
                new BigDecimal("144576.00"), new BigDecimal("54000.00"), new BigDecimal("0.98"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.reasons()).doesNotContain(ReasonCode.PRICE_VARIANCE);
    }

    @Test
    @DisplayName("a price difference outside tolerance raises PRICE_VARIANCE")
    void priceBeyondToleranceDetected() {
        Invoice invoice = new Invoice("INV-4", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1212.00"), new BigDecimal("145440.00"), new BigDecimal("0.98"))),
                new BigDecimal("145440.00"), new BigDecimal("54000.00"), new BigDecimal("0.98"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.reasons()).contains(ReasonCode.PRICE_VARIANCE);
    }

    @Test
    @DisplayName("a line total that does not equal quantity x unit price is flagged")
    void arithmeticMismatchDetected() {
        Invoice invoice = new Invoice("INV-5", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("150000.00"), new BigDecimal("0.98"))),
                new BigDecimal("150000.00"), new BigDecimal("54000.00"), new BigDecimal("0.98"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.reasons()).contains(ReasonCode.LINE_ARITHMETIC_MISMATCH);
    }

    @Test
    @DisplayName("an item that is not on the purchase order is an exception")
    void itemNotOnPurchaseOrder() {
        Invoice invoice = new Invoice("INV-6", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-999", BigDecimal.ONE, new BigDecimal("500.00"), new BigDecimal("500.00"), new BigDecimal("0.99"))),
                new BigDecimal("500.00"), BigDecimal.ZERO, new BigDecimal("0.99"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.reasons()).contains(ReasonCode.ITEM_NOT_ON_PO);
    }

    @Test
    @DisplayName("a missing goods receipt is an exception when policy requires one")
    void missingReceiptDetected() {
        Invoice invoice = new Invoice("INV-7", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("144000.00"), new BigDecimal("0.98"))),
                new BigDecimal("144000.00"), new BigDecimal("54000.00"), new BigDecimal("0.98"));

        MatchResult result = engine.match(purchaseOrder(), invoice, new Receipt(Map.of()), policy);

        assertThat(result.reasons()).contains(ReasonCode.MISSING_RECEIPT);
    }

    @Test
    @DisplayName("low extraction confidence alone routes the line to review, not to auto-match")
    void lowConfidenceRoutesToReview() {
        Invoice invoice = new Invoice("INV-8", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("144000.00"), new BigDecimal("0.40"))),
                new BigDecimal("144000.00"), new BigDecimal("54000.00"), new BigDecimal("0.95"));

        MatchResult result = engine.match(purchaseOrder(), invoice, fullReceipt(), policy);

        assertThat(result.lines().get(0).status()).isEqualTo(Status.REVIEW);
    }

    @Test
    @DisplayName("the result does not depend on the order lines appear in")
    void resultIsOrderIndependent() {
        Invoice ordered = new Invoice("INV-9a", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("144000.00"), new BigDecimal("0.98")),
                new InvoiceLine("2", "SKU-200", new BigDecimal("40"), new BigDecimal("250.50"), new BigDecimal("10020.00"), new BigDecimal("0.97"))),
                new BigDecimal("154020.00"), new BigDecimal("54000.00"), new BigDecimal("0.97"));
        Invoice reversed = new Invoice("INV-9b", "V-100", "INR", List.of(
                new InvoiceLine("2", "SKU-200", new BigDecimal("40"), new BigDecimal("250.50"), new BigDecimal("10020.00"), new BigDecimal("0.97")),
                new InvoiceLine("1", "SKU-100", new BigDecimal("120"), new BigDecimal("1200.00"), new BigDecimal("144000.00"), new BigDecimal("0.98"))),
                new BigDecimal("154020.00"), new BigDecimal("54000.00"), new BigDecimal("0.97"));

        assertThat(engine.match(purchaseOrder(), ordered, fullReceipt(), policy).lines())
                .isEqualTo(engine.match(purchaseOrder(), reversed, fullReceipt(), policy).lines());
    }

    @Test
    @DisplayName("a zero unit price on the purchase order does not divide by zero")
    void zeroPriceIsSafe() {
        PurchaseOrder po = new PurchaseOrder("PO-0", "V-100", "INR", List.of(
                new PurchaseOrderLine("1", "SKU-Z", new BigDecimal("5"), BigDecimal.ZERO, "EA")), BigDecimal.ZERO);
        Invoice invoice = new Invoice("INV-10", "V-100", "INR", List.of(
                new InvoiceLine("1", "SKU-Z", new BigDecimal("5"), BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("0.99"))),
                BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("0.99"));

        MatchResult result = engine.match(po, invoice, new Receipt(Map.of("SKU-Z", new BigDecimal("5"))), policy);

        assertThat(result).isNotNull();
        assertThat(result.reasons()).doesNotContain(ReasonCode.PRICE_VARIANCE);
    }
}
