package com.ratvic.api.recon;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.recon.ReconDtos.*;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class ReconController {
    private final ReconciliationService service;

    public ReconController(ReconciliationService service) { this.service = service; }

    @PostMapping("/purchase-orders")
    public ResponseEntity<Map<String, Object>> createPo(@Valid @RequestBody PurchaseOrderRequest request) {
        CurrentUser.requireApprover();
        var po = service.createPurchaseOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", po.getId(), "reference", po.getReference(), "total", po.total()));
    }

    @GetMapping("/purchase-orders")
    public PageResponse<Map<String, Object>> listPos(@RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "20") int size) {
        return service.listPurchaseOrders(page, size);
    }

    @PostMapping("/invoices")
    public ResponseEntity<InvoiceView> createInvoice(@Valid @RequestBody InvoiceRequest request) {
        CurrentUser.require(); // any authenticated member may submit; approval is separate
        return ResponseEntity.status(HttpStatus.CREATED).body(service.ingestAndReconcile(request));
    }

    @GetMapping("/invoices")
    public PageResponse<InvoiceView> listInvoices(@RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "20") int size,
                                                  @RequestParam(required = false) DocumentStatus status) {
        return service.listInvoices(page, size, status);
    }

    @GetMapping("/invoices/{id}")
    public InvoiceView getInvoice(@PathVariable UUID id) { return service.getInvoice(id); }

    @PostMapping("/invoices/{id}/rematch")
    public InvoiceView rematch(@PathVariable UUID id) {
        CurrentUser.requireApprover();
        return service.rematch(id);
    }

    @GetMapping("/exceptions")
    public PageResponse<ExceptionView> listExceptions(@RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size,
                                                      @RequestParam(required = false) ExceptionStatus status) {
        return service.listExceptions(page, size, status);
    }

    @PostMapping("/exceptions/{id}/resolution")
    public ResponseEntity<Void> resolve(@PathVariable UUID id, @Valid @RequestBody ResolveExceptionRequest request) {
        AppUserPrincipal principal = CurrentUser.require();
        if (!principal.canWrite()) throw com.ratvic.api.common.ApiException.forbidden("Analyst role or above required");
        service.resolveException(id, request, principal);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/approvals")
    public PageResponse<ApprovalView> listApprovals(@RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "20") int size,
                                                    @RequestParam(required = false) ApprovalStatus status) {
        return service.listApprovals(page, size, status);
    }

    @PostMapping("/approvals/{id}/decision")
    public ApprovalView decide(@PathVariable UUID id, @Valid @RequestBody DecisionRequest request) {
        return service.decide(id, request, CurrentUser.require());
    }

    @GetMapping("/reconciliation/settings")
    public ToleranceView settings() { return service.getTolerances(); }

    @PutMapping("/reconciliation/settings")
    public ToleranceView updateSettings(@Valid @RequestBody ToleranceUpdateRequest request) {
        return service.updateTolerances(request, CurrentUser.require());
    }
}
