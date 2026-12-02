package com.ratvic.api.crm;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.crm.CrmRepositories.*;
import com.ratvic.api.security.AppUserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class CrmService {
    private final CompanyRepository companies;
    private final ContactRepository contacts;
    private final LeadRepository leads;
    private final DealRepository deals;
    private final ActivityRepository activities;
    private final TaskRepository tasks;
    private final ProposalRepository proposals;
    private final AuditService audit;

    public CrmService(CompanyRepository companies, ContactRepository contacts, LeadRepository leads,
                      DealRepository deals, ActivityRepository activities, TaskRepository tasks,
                      ProposalRepository proposals, AuditService audit) {
        this.companies = companies;
        this.contacts = contacts;
        this.leads = leads;
        this.deals = deals;
        this.activities = activities;
        this.tasks = tasks;
        this.proposals = proposals;
        this.audit = audit;
    }

    /* ------------------------------------------------------------- companies */

    @Transactional
    public Company createCompany(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Company company = new Company();
        company.setOrgId(TenantContext.require());
        company.setName(str(body, "name", true));
        company.setDomain(str(body, "domain", false));
        company.setIndustry(str(body, "industry", false));
        company.setNotes(str(body, "notes", false));
        return companies.save(company);
    }

    public PageResponse<Company> listCompanies(int page, int size) {
        return PageResponse.of(companies.findByOrgIdOrderByNameAsc(TenantContext.require(), pageOf(page, size)), c -> c);
    }

    /* --------------------------------------------------------------- contacts */

    @Transactional
    public Contact createContact(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Contact contact = new Contact();
        contact.setOrgId(TenantContext.require());
        contact.setFullName(str(body, "fullName", true));
        contact.setEmail(str(body, "email", true));
        contact.setPhone(str(body, "phone", false));
        contact.setRole(str(body, "role", false));
        contact.setConsentMarketing(Boolean.TRUE.equals(body.get("consentMarketing")));
        if (body.get("companyId") != null) contact.setCompanyId(UUID.fromString(String.valueOf(body.get("companyId"))));
        return contacts.save(contact);
    }

    public PageResponse<Contact> listContacts(int page, int size) {
        return PageResponse.of(contacts.findByOrgIdOrderByFullNameAsc(TenantContext.require(), pageOf(page, size)), c -> c);
    }

    /* ------------------------------------------------------------------ leads */

    @Transactional
    public Lead createLead(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Lead lead = new Lead();
        lead.setOrgId(TenantContext.require());
        lead.setCompanyName(str(body, "companyName", true));
        lead.setContactName(str(body, "contactName", true));
        lead.setEmail(str(body, "email", true));
        lead.setPhone(str(body, "phone", false));
        lead.setNotes(str(body, "notes", false));
        if (body.get("source") != null) lead.setSource(LeadSource.valueOf(String.valueOf(body.get("source"))));
        if (body.get("estimatedValue") != null) lead.setEstimatedValue(new BigDecimal(String.valueOf(body.get("estimatedValue"))));
        Lead saved = leads.save(lead);
        audit.recordCurrent("crm.lead_created", "lead", saved.getId(), saved.getCompanyName());
        return saved;
    }

    @Transactional
    public Lead updateLeadStatus(UUID id, LeadStatus status, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Lead lead = leads.findByIdAndOrgId(id, TenantContext.require()).orElseThrow(() -> ApiException.notFound("Lead"));
        lead.setStatus(status);
        audit.recordCurrent("crm.lead_status", "lead", id, "status=" + status);
        return lead;
    }

    public PageResponse<Lead> listLeads(int page, int size, LeadStatus status) {
        UUID orgId = TenantContext.require();
        var pageable = pageOf(page, size);
        return PageResponse.of(status == null
                ? leads.findByOrgIdOrderByCreatedAtDesc(orgId, pageable)
                : leads.findByOrgIdAndStatusOrderByCreatedAtDesc(orgId, status, pageable), l -> l);
    }

    /* ------------------------------------------------------------------ deals */

    @Transactional
    public Deal createDeal(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Deal deal = new Deal();
        deal.setOrgId(TenantContext.require());
        deal.setTitle(str(body, "title", true));
        if (body.get("value") != null) deal.setValue(new BigDecimal(String.valueOf(body.get("value"))));
        if (body.get("companyId") != null) deal.setCompanyId(UUID.fromString(String.valueOf(body.get("companyId"))));
        deal.setOwnerUserId(principal.userId());
        return deals.save(deal);
    }

    @Transactional
    public Deal moveDeal(UUID id, DealStage stage, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Deal deal = deals.findByIdAndOrgId(id, TenantContext.require()).orElseThrow(() -> ApiException.notFound("Deal"));
        DealStage previous = deal.getStage();
        deal.moveTo(stage);
        audit.recordCurrent("crm.deal_stage", "deal", id, previous + " -> " + stage);
        return deal;
    }

    public PageResponse<Deal> listDeals(int page, int size) {
        return PageResponse.of(deals.findByOrgIdOrderByCreatedAtDesc(TenantContext.require(), pageOf(page, size)), d -> d);
    }

    /** Pipeline value by stage — computed from stored deals, not from a static chart. */
    public Map<String, Object> pipeline() {
        UUID orgId = TenantContext.require();
        Map<String, BigDecimal> byStage = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal weighted = BigDecimal.ZERO;
        for (DealStage stage : DealStage.values()) {
            var stageDeals = deals.findByOrgIdAndStage(orgId, stage);
            BigDecimal sum = stageDeals.stream().map(Deal::getValue).reduce(BigDecimal.ZERO, BigDecimal::add);
            byStage.put(stage.name(), sum);
            if (stage != DealStage.LOST) {
                total = total.add(sum);
                weighted = weighted.add(sum.multiply(BigDecimal.valueOf(stage == DealStage.WON ? 100 : 0).add(
                        BigDecimal.valueOf(0))).divide(BigDecimal.valueOf(100)));
            }
        }
        return Map.of("byStage", byStage, "openValue", total, "weightedValue", weighted);
    }

    /* -------------------------------------------------------- tasks/activity */

    @Transactional
    public CrmTask createTask(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        CrmTask task = new CrmTask();
        task.setOrgId(TenantContext.require());
        task.setTitle(str(body, "title", true));
        task.setAssigneeUserId(principal.userId());
        return tasks.save(task);
    }

    @Transactional
    public CrmTask completeTask(UUID id, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        CrmTask task = tasks.findByIdAndOrgId(id, TenantContext.require()).orElseThrow(() -> ApiException.notFound("Task"));
        task.setCompleted(true);
        return task;
    }

    public PageResponse<CrmTask> openTasks(int page, int size) {
        return PageResponse.of(tasks.findByOrgIdAndCompletedFalseOrderByDueAtAsc(TenantContext.require(), pageOf(page, size)), t -> t);
    }

    @Transactional
    public Activity logActivity(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Activity activity = new Activity();
        activity.setOrgId(TenantContext.require());
        activity.setSummary(str(body, "summary", true));
        if (body.get("type") != null) activity.setType(ActivityType.valueOf(String.valueOf(body.get("type"))));
        activity.setOccurredAt(Instant.now());
        return activities.save(activity);
    }

    public PageResponse<Activity> recentActivity(int page, int size) {
        return PageResponse.of(activities.findByOrgIdOrderByOccurredAtDesc(TenantContext.require(), pageOf(page, size)), a -> a);
    }

    /* -------------------------------------------------------------- proposals */

    @Transactional
    public Proposal createProposal(Map<String, Object> body, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Proposal proposal = new Proposal();
        proposal.setOrgId(TenantContext.require());
        proposal.setDealId(UUID.fromString(str(body, "dealId", true)));
        proposal.setTitle(str(body, "title", true));
        proposal.setAmount(new BigDecimal(str(body, "amount", true)));
        return proposals.save(proposal);
    }

    @Transactional
    public Proposal setProposalStatus(UUID id, ProposalStatus status, AppUserPrincipal principal) {
        requireCrmWrite(principal);
        Proposal proposal = proposals.findByIdAndOrgId(id, TenantContext.require()).orElseThrow(() -> ApiException.notFound("Proposal"));
        proposal.setStatus(status);
        if (status == ProposalStatus.SENT) proposal.setSentAt(Instant.now());
        if (status == ProposalStatus.ACCEPTED || status == ProposalStatus.DECLINED) proposal.setDecidedAt(Instant.now());
        return proposal;
    }

    /* ---------------------------------------------------------------- helpers */

    private static PageRequest pageOf(int page, int size) {
        return PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
    }

    private static void requireCrmWrite(AppUserPrincipal principal) {
        if (!principal.canWrite()) throw ApiException.forbidden("Analyst role or above required for CRM writes");
    }

    private static String str(Map<String, Object> body, String key, boolean required) {
        Object value = body.get(key);
        if (value == null || String.valueOf(value).isBlank()) {
            if (required) throw ApiException.badRequest("missing_field", key + " is required");
            return null;
        }
        return String.valueOf(value).trim();
    }
}
