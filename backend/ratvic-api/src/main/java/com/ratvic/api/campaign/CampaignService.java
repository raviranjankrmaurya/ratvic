package com.ratvic.api.campaign;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.campaign.CampaignRepositories.*;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.config.RatvicProperties;
import com.ratvic.api.security.AppUserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

/**
 * Campaign lifecycle: audience, consent, suppression, scheduling, delivery records and
 * retries. Two rules are absolute and enforced here, not in the UI:
 *   1. A marketing email is only sent to a contact with a recorded consent.
 *   2. An address on the suppression list is never sent to, whatever the consent says.
 */
@Service
public class CampaignService {
    private static final Logger log = LoggerFactory.getLogger(CampaignService.class);
    private static final int MAX_ATTEMPTS = 3;

    private final ContactRepository contacts;
    private final SuppressionRepository suppressions;
    private final TemplateRepository templates;
    private final SegmentRepository segments;
    private final CampaignRepository campaigns;
    private final RecipientRepository recipients;
    private final EmailSender sender;
    private final AuditService audit;
    private final RatvicProperties properties;

    public CampaignService(ContactRepository contacts, SuppressionRepository suppressions, TemplateRepository templates,
                           SegmentRepository segments, CampaignRepository campaigns, RecipientRepository recipients,
                           EmailSender sender, AuditService audit, RatvicProperties properties) {
        this.contacts = contacts;
        this.suppressions = suppressions;
        this.templates = templates;
        this.segments = segments;
        this.campaigns = campaigns;
        this.recipients = recipients;
        this.sender = sender;
        this.audit = audit;
        this.properties = properties;
    }

    /* -------------------------------------------------------------- audience */

    @Transactional
    public EmailContact upsertContact(String email, String fullName, boolean consent, String source, String tags) {
        UUID orgId = TenantContext.require();
        String normalised = email.trim().toLowerCase(Locale.ROOT);
        EmailContact contact = contacts.findByOrgIdAndEmailIgnoreCase(orgId, normalised).orElseGet(() -> {
            EmailContact fresh = new EmailContact();
            fresh.setOrgId(orgId);
            fresh.setEmail(normalised);
            return fresh;
        });
        contact.setFullName(fullName);
        contact.setTags(tags);
        if (consent && !contact.isConsent()) {
            contact.setConsent(true);
            contact.setConsentAt(Instant.now());
            contact.setConsentSource(source == null ? "unspecified" : source);
        }
        return contacts.save(contact);
    }

    public PageResponse<EmailContact> listContacts(int page, int size) {
        return PageResponse.of(contacts.findByOrgIdOrderByCreatedAtDesc(TenantContext.require(),
                PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))), c -> c);
    }

    @Transactional
    public void unsubscribe(String email, String reason) {
        UUID orgId = TenantContext.require();
        String normalised = email.trim().toLowerCase(Locale.ROOT);
        contacts.findByOrgIdAndEmailIgnoreCase(orgId, normalised).ifPresent(c -> {
            c.setConsent(false);
            c.setStatus(ContactStatus.UNSUBSCRIBED);
        });
        if (!suppressions.existsByOrgIdAndEmailIgnoreCase(orgId, normalised)) {
            SuppressionEntry entry = new SuppressionEntry();
            entry.setOrgId(orgId);
            entry.setEmail(normalised);
            entry.setReason(reason == null ? "unsubscribe" : reason);
            suppressions.save(entry);
        }
        audit.recordCurrent("email.unsubscribed", "email_contact", null, normalised);
    }

    /* ------------------------------------------------------------- campaigns */

    @Transactional
    public Campaign create(Map<String, Object> body, AppUserPrincipal principal) {
        if (!principal.isAdmin()) throw ApiException.forbidden("Only administrators can create campaigns");
        UUID orgId = TenantContext.require();
        Campaign campaign = new Campaign();
        campaign.setOrgId(orgId);
        campaign.setName(required(body, "name"));
        campaign.setSubject(required(body, "subject"));
        campaign.setPreheader((String) body.getOrDefault("preheader", ""));
        campaign.setSegmentId(UUID.fromString(required(body, "segmentId")));
        campaign.setTemplateId(UUID.fromString(required(body, "templateId")));
        segments.findByIdAndOrgId(campaign.getSegmentId(), orgId).orElseThrow(() -> ApiException.badRequest("segment_unknown", "Segment not found"));
        templates.findByIdAndOrgId(campaign.getTemplateId(), orgId).orElseThrow(() -> ApiException.badRequest("template_unknown", "Template not found"));
        Campaign saved = campaigns.save(campaign);
        audit.recordCurrent("campaign.created", "campaign", saved.getId(), saved.getName());
        return saved;
    }

    public PageResponse<Campaign> list(int page, int size) {
        return PageResponse.of(campaigns.findByOrgIdOrderByCreatedAtDesc(TenantContext.require(),
                PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))), c -> c);
    }

    @Transactional
    public Campaign schedule(UUID campaignId, Instant when, AppUserPrincipal principal) {
        if (!principal.isAdmin()) throw ApiException.forbidden("Only administrators can schedule campaigns");
        Campaign campaign = campaigns.findByIdAndOrgId(campaignId, TenantContext.require())
                .orElseThrow(() -> ApiException.notFound("Campaign"));
        if (campaign.getStatus() == CampaignStatus.SENT) {
            throw ApiException.conflict("already_sent", "This campaign has already been sent");
        }
        campaign.setScheduledAt(when);
        campaign.setStatus(CampaignStatus.SCHEDULED);
        audit.recordCurrent("campaign.scheduled", "campaign", campaignId, "at " + when);
        return campaign;
    }

    /** Scheduled dispatch. Runs every minute; the database is the source of truth for due work. */
    @Scheduled(fixedDelay = 60_000)
    public void dispatchDueCampaigns() {
        for (Campaign campaign : campaigns.findByStatusAndScheduledAtLessThanEqual(CampaignStatus.SCHEDULED, Instant.now())) {
            try {
                TenantContext.set(campaign.getOrgId());
                send(campaign.getId());
            } catch (RuntimeException ex) {
                log.error("Campaign {} dispatch failed", campaign.getId(), ex);
                campaign.setStatus(CampaignStatus.FAILED);
                campaigns.save(campaign);
            } finally {
                TenantContext.clear();
            }
        }
    }

    /**
     * Sends one campaign. Every recipient is re-checked for consent and suppression at
     * send time, because consent can be withdrawn between scheduling and dispatch.
     */
    @Transactional
    public Map<String, Object> send(UUID campaignId) {
        UUID orgId = TenantContext.require();
        Campaign campaign = campaigns.findByIdAndOrgId(campaignId, orgId).orElseThrow(() -> ApiException.notFound("Campaign"));
        if (campaign.getStatus() == CampaignStatus.SENT) {
            throw ApiException.conflict("already_sent", "This campaign has already been sent");
        }
        Segment segment = segments.findByIdAndOrgId(campaign.getSegmentId(), orgId).orElseThrow(() -> ApiException.notFound("Segment"));
        EmailTemplate template = templates.findByIdAndOrgId(campaign.getTemplateId(), orgId).orElseThrow(() -> ApiException.notFound("Template"));

        campaign.setStatus(CampaignStatus.SENDING);
        List<EmailContact> audience = contacts.findSendable(orgId, segment.getTagFilter());

        int sent = 0, failed = 0, skipped = 0;
        for (EmailContact contact : audience) {
            if (!contact.isConsent() || contact.getStatus() != ContactStatus.ACTIVE) {
                recordSkipped(campaign, contact.getEmail(), RecipientStatus.SKIPPED_NO_CONSENT);
                skipped++;
                continue;
            }
            if (suppressions.existsByOrgIdAndEmailIgnoreCase(orgId, contact.getEmail())) {
                recordSkipped(campaign, contact.getEmail(), RecipientStatus.SUPPRESSED);
                skipped++;
                continue;
            }
            CampaignRecipient recipient = new CampaignRecipient();
            recipient.setOrgId(orgId);
            recipient.setCampaignId(campaign.getId());
            recipient.setEmail(contact.getEmail());

            try {
                String html = render(template.getHtmlBody(), contact, campaign);
                String text = render(template.getTextBody() == null ? stripHtml(template.getHtmlBody()) : template.getTextBody(), contact, campaign);
                String messageId = sender.send(new EmailSender.OutboundEmail(contact.getEmail(), campaign.getSubject(),
                        html, text, unsubscribeUrl(contact.getEmail())));
                recipient.setStatus(RecipientStatus.SENT);
                recipient.setProviderMessageId(messageId);
                recipient.setSentAt(Instant.now());
                recipient.setAttempts(1);
                sent++;
            } catch (RuntimeException ex) {
                recipient.setStatus(RecipientStatus.FAILED);
                recipient.setError(truncate(ex.getMessage(), 500));
                recipient.setAttempts(1);
                failed++;
            }
            recipients.save(recipient);
        }

        campaign.setSentCount(sent);
        campaign.setFailedCount(failed);
        campaign.setSkippedCount(skipped);
        campaign.setStatus(sent > 0 || failed == 0 ? CampaignStatus.SENT : CampaignStatus.FAILED);
        campaign.setSentAt(Instant.now());
        audit.recordCurrent("campaign.sent", "campaign", campaignId,
                "sent=" + sent + " failed=" + failed + " skipped=" + skipped + " provider=" + sender.providerName());

        return Map.of("sent", sent, "failed", failed, "skipped", skipped, "provider", sender.providerName());
    }

    /** Retries failed deliveries, up to three attempts per recipient. */
    @Transactional
    public Map<String, Object> retryFailures(UUID campaignId) {
        UUID orgId = TenantContext.require();
        Campaign campaign = campaigns.findByIdAndOrgId(campaignId, orgId).orElseThrow(() -> ApiException.notFound("Campaign"));
        EmailTemplate template = templates.findByIdAndOrgId(campaign.getTemplateId(), orgId).orElseThrow(() -> ApiException.notFound("Template"));
        int retried = 0, succeeded = 0;

        for (CampaignRecipient recipient : recipients.findByCampaignIdAndStatus(campaignId, RecipientStatus.FAILED)) {
            if (recipient.getAttempts() >= MAX_ATTEMPTS) continue;
            if (suppressions.existsByOrgIdAndEmailIgnoreCase(orgId, recipient.getEmail())) continue;
            retried++;
            recipient.setAttempts(recipient.getAttempts() + 1);
            try {
                String html = render(template.getHtmlBody(), null, campaign);
                String messageId = sender.send(new EmailSender.OutboundEmail(recipient.getEmail(), campaign.getSubject(),
                        html, stripHtml(html), unsubscribeUrl(recipient.getEmail())));
                recipient.setStatus(RecipientStatus.SENT);
                recipient.setProviderMessageId(messageId);
                recipient.setSentAt(Instant.now());
                recipient.setError(null);
                succeeded++;
            } catch (RuntimeException ex) {
                recipient.setError(truncate(ex.getMessage(), 500));
            }
            recipients.save(recipient);
        }
        campaign.setSentCount((int) recipients.countByCampaignIdAndStatus(campaignId, RecipientStatus.SENT));
        campaign.setFailedCount((int) recipients.countByCampaignIdAndStatus(campaignId, RecipientStatus.FAILED));
        audit.recordCurrent("campaign.retried", "campaign", campaignId, "retried=" + retried + " succeeded=" + succeeded);
        return Map.of("retried", retried, "succeeded", succeeded);
    }

    /** Delivery analytics computed from stored recipient rows, not from provider dashboards. */
    public Map<String, Object> stats(UUID campaignId) {
        UUID orgId = TenantContext.require();
        Campaign campaign = campaigns.findByIdAndOrgId(campaignId, orgId).orElseThrow(() -> ApiException.notFound("Campaign"));
        List<CampaignRecipient> rows = recipients.findByCampaignId(campaignId);
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (RecipientStatus status : RecipientStatus.values()) {
            byStatus.put(status.name(), rows.stream().filter(r -> r.getStatus() == status).count());
        }
        long total = rows.size();
        long sent = byStatus.getOrDefault("SENT", 0L);
        return Map.of(
                "campaignId", campaign.getId(),
                "status", campaign.getStatus().name(),
                "total", total,
                "sent", sent,
                "deliveryRate", total == 0 ? 0d : Math.round((sent * 10000d / total)) / 100d,
                "byStatus", byStatus);
    }

    /** Recorded bounces and complaints move a contact out of the sendable audience permanently. */
    @Transactional
    public void recordBounce(String email, boolean complaint) {
        UUID orgId = TenantContext.require();
        contacts.findByOrgIdAndEmailIgnoreCase(orgId, email).ifPresent(c -> {
            c.setStatus(complaint ? ContactStatus.COMPLAINED : ContactStatus.BOUNCED);
            c.setConsent(false);
            contacts.save(c);
        });
        if (!suppressions.existsByOrgIdAndEmailIgnoreCase(orgId, email)) {
            SuppressionEntry entry = new SuppressionEntry();
            entry.setOrgId(orgId);
            entry.setEmail(email.toLowerCase(Locale.ROOT));
            entry.setReason(complaint ? "complaint" : "hard_bounce");
            suppressions.save(entry);
        }
    }

    /* ---------------------------------------------------------------- helpers */

    public String unsubscribeUrl(String email) {
        return "https://api.ratvic.com/api/v1/public/unsubscribe?e=" + java.net.URLEncoder.encode(email, StandardCharsets.UTF_8)
                + "&t=" + sign(email);
    }

    public boolean verifyUnsubscribe(String email, String token) {
        return sign(email).equals(token);
    }

    private String sign(String email) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.security().jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(email.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8))).substring(0, 32);
        } catch (Exception e) {
            throw new IllegalStateException("Cannot sign unsubscribe token", e);
        }
    }

    private void recordSkipped(Campaign campaign, String email, RecipientStatus status) {
        CampaignRecipient recipient = new CampaignRecipient();
        recipient.setOrgId(campaign.getOrgId());
        recipient.setCampaignId(campaign.getId());
        recipient.setEmail(email);
        recipient.setStatus(status);
        recipients.save(recipient);
    }

    private static String render(String body, EmailContact contact, Campaign campaign) {
        if (body == null) return "";
        String name = contact == null || contact.getFullName() == null ? "there" : contact.getFullName();
        return body.replace("{{name}}", name).replace("{{subject}}", campaign.getSubject());
    }

    private static String stripHtml(String html) {
        return html == null ? "" : html.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim();
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max);
    }

    private static String required(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null || String.valueOf(value).isBlank()) throw ApiException.badRequest("missing_field", key + " is required");
        return String.valueOf(value);
    }
}
