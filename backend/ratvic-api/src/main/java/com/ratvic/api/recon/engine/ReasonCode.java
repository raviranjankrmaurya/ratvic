package com.ratvic.api.recon.engine;

/**
 * Every non-matched outcome carries at least one of these. Reason codes are the
 * reporting dimension operations teams actually use, so they are stable and few.
 */
public enum ReasonCode {
    ITEM_NOT_ON_PO("Item on the invoice does not appear on the purchase order"),
    QUANTITY_VARIANCE("Billed quantity differs from the received or ordered quantity beyond tolerance"),
    PRICE_VARIANCE("Unit price differs from the purchase order beyond tolerance"),
    LINE_ARITHMETIC_MISMATCH("Quantity multiplied by unit price does not equal the stated line total"),
    TOTAL_MISMATCH("Invoice total does not equal the sum of its line items"),
    TAX_VARIANCE("Tax amount differs from the purchase order beyond tolerance"),
    MISSING_RECEIPT("Goods receipt is required by policy but none is recorded"),
    DUPLICATE_INVOICE("An invoice with the same vendor, number and amount already exists"),
    LOW_EXTRACTION_CONFIDENCE("One or more fields were extracted below the confidence threshold"),
    VENDOR_UNKNOWN("Vendor is not present in the organisation's vendor master");

    private final String description;

    ReasonCode(String description) { this.description = description; }

    public String description() { return description; }
}
