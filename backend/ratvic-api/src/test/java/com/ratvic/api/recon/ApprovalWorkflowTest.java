package com.ratvic.api.recon;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.recon.ReconDtos.DecisionRequest;
import com.ratvic.api.recon.ReconRepositories.*;
import com.ratvic.api.recon.engine.MatchingEngine;
import com.ratvic.api.security.AppUserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Approval rules are enforced in the service, not in the client. These tests pin the
 * three properties that matter: role checks, segregation of duties and the second
 * approver requirement above the configured amount.
 */
class ApprovalWorkflowTest {

    private final UUID orgId = UUID.randomUUID();
    private final UUID invoiceId = UUID.randomUUID();
    private final UUID approvalId = UUID.randomUUID();
    private ApprovalRepository approvals;
    private InvoiceRepository invoices;
    private ReconciliationService service;
    private ApprovalRequest approval;

    @BeforeEach
    void setUp() {
        approvals = Mockito.mock(ApprovalRepository.class);
        invoices = Mockito.mock(InvoiceRepository.class);
        approval = new ApprovalRequest();
        approval.setId(approvalId);
        approval.setOrgId(orgId);
        approval.setInvoiceId(invoiceId);
        approval.setAmount(new BigDecimal("750000.00"));
        approval.setSecondApproverRequired(true);
        approval.setStatus(ApprovalStatus.PENDING);

        service = new ReconciliationService(
                Mockito.mock(PurchaseOrderRepository.class), invoices, Mockito.mock(MatchRecordRepository.class),
                Mockito.mock(ExceptionRepository.class), approvals, Mockito.mock(ToleranceRepository.class),
                Mockito.mock(VendorRepository.class), new MatchingEngine(), Mockito.mock(AuditService.class));

        when(approvals.findByIdAndOrgId(approvalId, orgId)).thenReturn(Optional.of(approval));
        when(approvals.save(any())).thenAnswer(inv -> inv.getArgument(0));
        TenantContext.set(orgId);
    }

    @AfterEach
    void tearDown() { TenantContext.clear(); }

    private AppUserPrincipal principal(String role) {
        return new AppUserPrincipal(UUID.randomUUID(), orgId, "approver@example.com", role);
    }

    @Test
    @DisplayName("an analyst cannot approve, even with a valid approval id")
    void analystCannotApprove() {
        assertThatThrownBy(() -> service.decide(approvalId, new DecisionRequest("APPROVE", null), principal("ANALYST")))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("APPROVER");
    }

    @Test
    @DisplayName("the first approval above the threshold leaves the request pending for a second approver")
    void firstApprovalKeepsPending() {
        var view = service.decide(approvalId, new DecisionRequest("APPROVE", "Checked against GRN"), principal("APPROVER"));
        assertThat(view.status()).isEqualTo("PENDING");
        assertThat(approval.getSecondApproverId()).isNotNull();
    }

    @Test
    @DisplayName("the same approver cannot satisfy the second-approver requirement")
    void sameApproverCannotApproveTwice() {
        AppUserPrincipal approver = principal("APPROVER");
        service.decide(approvalId, new DecisionRequest("APPROVE", null), approver);

        assertThatThrownBy(() -> service.decide(approvalId, new DecisionRequest("APPROVE", null), approver))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("different approver");
    }

    @Test
    @DisplayName("two different approvers complete the approval")
    void twoApproversComplete() {
        service.decide(approvalId, new DecisionRequest("APPROVE", null), principal("APPROVER"));
        when(invoices.findByIdAndOrgId(invoiceId, orgId)).thenReturn(Optional.empty());
        var view = service.decide(approvalId, new DecisionRequest("APPROVE", "Confirmed"), principal("ADMIN"));
        assertThat(view.status()).isEqualTo("APPROVED");
        assertThat(approval.getDecidedAt()).isNotNull();
    }

    @Test
    @DisplayName("a rejected request cannot be approved afterwards")
    void rejectedIsTerminal() {
        when(invoices.findByIdAndOrgId(invoiceId, orgId)).thenReturn(Optional.empty());
        service.decide(approvalId, new DecisionRequest("REJECT", "Variance too large"), principal("ADMIN"));
        assertThat(approval.getStatus()).isEqualTo(ApprovalStatus.REJECTED);

        assertThatThrownBy(() -> service.decide(approvalId, new DecisionRequest("APPROVE", null), principal("OWNER")))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already been decided");
    }
}
