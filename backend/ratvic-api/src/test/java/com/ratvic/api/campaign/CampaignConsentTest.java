package com.ratvic.api.campaign;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.config.RatvicProperties;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * Consent and suppression are enforced at send time, not at list-build time: a contact
 * who withdraws consent between scheduling and dispatch must not receive the email.
 */
class CampaignConsentTest {

    private final UUID orgId = UUID.randomUUID();
    private final UUID campaignId = UUID.randomUUID();
    private final List<EmailSender.OutboundEmail> delivered = new ArrayList<>();
    private CampaignContactRepository contacts;
    private SuppressionRepository suppressions;
    private CampaignService service;
    private Campaign campaign;

    @BeforeEach
    void setUp() {
        contacts = mock(CampaignContactRepository.class);
        suppressions = mock(SuppressionRepository.class);
        CampaignRepository campaigns = mock(CampaignRepository.class);
        RecipientRepository recipients = mock(RecipientRepository.class);
        TemplateRepository templates = mock(TemplateRepository.class);
        SegmentRepository segments = mock(SegmentRepository.class);

        campaign = new Campaign();
        campaign.setId(campaignId);
        campaign.setOrgId(orgId);
        campaign.setName("Q4 operations note");
        campaign.setSubject("A shorter exception list");
        campaign.setSegmentId(UUID.randomUUID());
        campaign.setTemplateId(UUID.randomUUID());

        when(campaigns.findByIdAndOrgId(campaignId, orgId)).thenReturn(Optional.of(campaign));
        when(campaigns.save(any())).thenAnswer(i -> i.getArgument(0));
        when(segments.findByIdAndOrgId(any(), any())).thenReturn(Optional.of(new Segment()));
        EmailTemplate template = new EmailTemplate();
        template.setHtmlBody("<p>Hello {{name}}</p>");
        when(templates.findByIdAndOrgId(any(), any())).thenReturn(Optional.of(template));
        when(recipients.save(any())).thenAnswer(i -> i.getArgument(0));
        when(recipients.findByCampaignId(any())).thenReturn(List.of());

        EmailSender sender = new EmailSender() {
            @Override
            public String send(OutboundEmail email) {
                delivered.add(email);
                return "msg-" + UUID.randomUUID();
            }

            @Override
            public String providerName() { return "test"; }
        };

        RatvicProperties properties = new RatvicProperties(
                new RatvicProperties.Security("test-secret-that-is-long-enough-for-hmac", 30, 14, List.of(), 120),
                new RatvicProperties.Storage("local", "/tmp"),
                new RatvicProperties.Email("resend", "", "RATVIC <hello@ratvic.in>", "hello@ratvic.in"),
                new RatvicProperties.Ai(false, 4000),
                new RatvicProperties.Media("local", "", "", "", "", "", "", "auto", true,
                        20L * 1024 * 1024, 900, java.util.List.of(320, 640, 1280), java.util.List.of("WEBP", "AVIF"),
                        0.82f, 160, 8000, "public, max-age=31536000, immutable", "/tmp/ratvic-media"),
                new RatvicProperties.Clerk(false, "", "", "", "", true));

        service = new CampaignService(contacts, suppressions, templates, segments, campaigns, recipients,
                sender, mock(AuditService.class), properties);

        TenantContext.set(orgId);
    }

    @AfterEach
    void tearDown() { TenantContext.clear(); }

    private EmailContact contact(String email, boolean consent, ContactStatus status) {
        EmailContact c = new EmailContact();
        c.setOrgId(orgId);
        c.setEmail(email);
        c.setFullName("Priya");
        c.setConsent(consent);
        c.setConsentAt(consent ? Instant.now() : null);
        c.setStatus(status);
        return c;
    }

    @Test
    @DisplayName("only consenting, active contacts receive the campaign")
    void onlyConsentingContactsReceive() {
        when(contacts.findSendable(orgId, null)).thenReturn(List.of(
                contact("consented@example.com", true, ContactStatus.ACTIVE),
                contact("no-consent@example.com", false, ContactStatus.ACTIVE),
                contact("unsubscribed@example.com", true, ContactStatus.UNSUBSCRIBED)));
        when(suppressions.existsByOrgIdAndEmailIgnoreCase(any(), anyString())).thenReturn(false);

        var result = service.send(campaignId);

        assertThat(result.get("sent")).isEqualTo(1);
        assertThat(result.get("skipped")).isEqualTo(2);
        assertThat(delivered).hasSize(1);
        assertThat(delivered.get(0).to()).isEqualTo("consented@example.com");
        assertThat(delivered.get(0).unsubscribeUrl()).contains("unsubscribe");
    }

    @Test
    @DisplayName("a suppressed address is never sent to, even with consent on record")
    void suppressedAddressIsSkipped() {
        when(contacts.findSendable(orgId, null)).thenReturn(List.of(contact("bounced@example.com", true, ContactStatus.ACTIVE)));
        when(suppressions.existsByOrgIdAndEmailIgnoreCase(orgId, "bounced@example.com")).thenReturn(true);

        var result = service.send(campaignId);

        assertThat(result.get("sent")).isEqualTo(0);
        assertThat(result.get("skipped")).isEqualTo(1);
        assertThat(delivered).isEmpty();
    }

    @Test
    @DisplayName("the unsubscribe token is an HMAC and rejects a forged address")
    void unsubscribeTokenIsSigned() {
        String token = service.unsubscribeUrl("person@example.com");
        String signature = token.substring(token.indexOf("&t=") + 3);
        assertThat(service.verifyUnsubscribe("person@example.com", signature)).isTrue();
        assertThat(service.verifyUnsubscribe("someone-else@example.com", signature)).isFalse();
    }
}
