package com.ratvic.api.admin;

import com.ratvic.api.audit.AuditLogRepository;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.organisation.MembershipRepository;
import com.ratvic.api.organisation.Organisation;
import com.ratvic.api.organisation.OrganisationRepository;
import com.ratvic.api.publicapi.Enquiry;
import com.ratvic.api.publicapi.EnquiryRepository;
import com.ratvic.api.security.AppUserPrincipal;
import com.ratvic.api.security.CurrentUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Administration console endpoints. Everything here requires the OWNER role: the console
 * is a platform surface, and its reads cross organisation boundaries by design, so the
 * check is explicit and narrow rather than implied by "admin".
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final OrganisationRepository organisations;
    private final MembershipRepository memberships;
    private final AuditLogRepository auditLogs;
    private final EnquiryRepository enquiries;

    public AdminController(OrganisationRepository organisations, MembershipRepository memberships,
                           AuditLogRepository auditLogs, EnquiryRepository enquiries) {
        this.organisations = organisations;
        this.memberships = memberships;
        this.auditLogs = auditLogs;
        this.enquiries = enquiries;
    }

    private void requireOwner() {
        AppUserPrincipal principal = CurrentUser.require();
        if (!principal.isOwner()) throw ApiException.forbidden("Platform administration requires the OWNER role");
    }

    public record OrganisationRow(String id, String name, String slug, String planCode, String status, long members) {}

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        requireOwner();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("organisations", organisations.count());
        result.put("auditEvents", auditLogs.count());
        result.put("openEnquiries", enquiries.count());
        result.put("generatedAt", java.time.Instant.now());
        return result;
    }

    @GetMapping("/organisations")
    public PageResponse<OrganisationRow> organisationList(@RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "20") int size) {
        requireOwner();
        var result = organisations.findAll(PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return PageResponse.of(result, (Organisation org) -> new OrganisationRow(org.getId().toString(), org.getName(),
                org.getSlug(), org.getPlanCode(), org.getStatus().name(), memberships.findByOrgIdOrderByCreatedAtAsc(org.getId()).size()));
    }

    @GetMapping("/enquiries")
    public PageResponse<Map<String, Object>> enquiryList(@RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "20") int size) {
        requireOwner();
        var result = enquiries.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return PageResponse.of(result, (Enquiry e) -> Map.<String, Object>of(
                "id", e.getId(), "kind", e.getKind(), "name", e.getName(), "email", e.getEmail(),
                "company", e.getCompany(), "interest", e.getInterest() == null ? "" : e.getInterest(),
                "createdAt", e.getCreatedAt(), "status", e.getStatus()));
    }

    /** Product catalogue is configuration, not customer data: it ships with the platform. */
    @GetMapping("/products")
    public List<Map<String, String>> products() {
        CurrentUser.requireAdmin();
        return List.of(
                Map.of("code", "RECONCILIATION", "name", "Invoice & PO reconciliation", "status", "GENERAL_AVAILABILITY",
                        "description", "Deterministic three-way match with AI-assisted extraction and human approval."),
                Map.of("code", "DOCUMENT_INTELLIGENCE", "name", "Document intelligence", "status", "GENERAL_AVAILABILITY",
                        "description", "Typed extraction with per-field confidence and provenance."),
                Map.of("code", "AGENT_GOVERNANCE", "name", "Agent governance", "status", "GENERAL_AVAILABILITY",
                        "description", "Tool allowlists, evaluation runs, audit and emergency disable."),
                Map.of("code", "CAMPAIGNS", "name", "Email campaigns", "status", "BETA",
                        "description", "Consent-aware campaign delivery with suppression and retry handling."),
                Map.of("code", "CRM", "name", "CRM", "status", "INTERNAL",
                        "description", "Leads, deals, proposals and activity for the RATVIC commercial team."));
    }

    @GetMapping("/context")
    public Map<String, Object> context() {
        return Map.of("organisationId", TenantContext.require(), "role", CurrentUser.require().role());
    }
}
