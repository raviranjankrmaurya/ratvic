package com.ratvic.api.recon;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ReconDtos {
    private ReconDtos() {}

    public record PurchaseOrderLineRequest(
            @NotBlank String lineRef,
            @NotBlank String itemCode,
            @NotNull @DecimalMin("0.0001") BigDecimal quantity,
            @NotNull @DecimalMin("0.00") BigDecimal unitPrice,
            String unit) {}

    public record PurchaseOrderRequest(
            @NotBlank @Size(max = 64) String reference,
            @NotNull UUID vendorId,
            @NotNull @DecimalMin("0.00") BigDecimal taxAmount,
            @NotEmpty List<@Valid PurchaseOrderLineRequest> lines) {}

    public record InvoiceLineRequest(
            @NotBlank String lineRef,
            @NotBlank String itemCode,
            @NotNull @DecimalMin("0.0000") BigDecimal quantity,
            @NotNull @DecimalMin("0.00") BigDecimal unitPrice,
            @NotNull @DecimalMin("0.00") BigDecimal lineTotal,
            @DecimalMin("0.000") @DecimalMax("1.000") BigDecimal confidence) {}

    public record InvoiceRequest(
            @NotBlank @Size(max = 64) String reference,
            @NotNull UUID vendorId,
            @NotNull UUID purchaseOrderId,
            UUID documentId,
            @NotNull @DecimalMin("0.00") BigDecimal statedTotal,
            @NotNull @DecimalMin("0.00") BigDecimal statedTax,
            @NotNull @NotEmpty List<@Valid InvoiceLineRequest> lines) {}

    public record InvoiceView(UUID id, String reference, String vendorName, String poReference, BigDecimal statedTotal,
                              DocumentStatus status, BigDecimal extractionConfidence, Instant receivedAt,
                              MatchView match) {}

    public record MatchView(UUID id, String outcome, List<String> reasonCodes, BigDecimal invoiceTotal,
                            BigDecimal expectedTotal, BigDecimal variance, String summary, String ruleVersion,
                            Instant evaluatedAt) {}

    public record ExceptionView(UUID id, UUID invoiceId, String invoiceReference, String reasonCode, String detail,
                                BigDecimal amountAtRisk, String status, Instant createdAt, Instant resolvedAt) {}

    public record ApprovalView(UUID id, UUID invoiceId, String invoiceReference, BigDecimal amount, String status,
                               boolean secondApproverRequired, UUID decidedBy, Instant decidedAt, Instant createdAt) {}

    public record DecisionRequest(@NotBlank @Pattern(regexp = "APPROVE|REJECT") String decision,
                                  @Size(max = 1000) String comment) {}

    public record ResolveExceptionRequest(@NotBlank @Pattern(regexp = "RESOLVE|DISMISS") String resolution,
                                          @NotBlank @Size(min = 5, max = 1000) String note) {}

    public record ToleranceView(BigDecimal priceTolerancePct, BigDecimal quantityToleranceUnits, boolean requireReceipt,
                                BigDecimal amountTolerance, BigDecimal minConfidence, BigDecimal secondApproverAbove,
                                int version) {}

    public record ToleranceUpdateRequest(
            @NotNull @DecimalMin("0.0") @DecimalMax("25.0") BigDecimal priceTolerancePct,
            @NotNull @DecimalMin("0.0") BigDecimal quantityToleranceUnits,
            @NotNull Boolean requireReceipt,
            @NotNull @DecimalMin("0.0") BigDecimal amountTolerance,
            @NotNull @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal minConfidence,
            @NotNull @DecimalMin("0.0") BigDecimal secondApproverAbove) {}
}
