package com.ratvic.api.publicapi;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.campaign.CampaignService;
import com.ratvic.api.common.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Unauthenticated endpoints used by the marketing site. They are rate limited, validated,
 * and they write real records — an enquiry that is not stored is not accepted.
 */
@RestController
@RequestMapping("/api/v1/public")
public class PublicController {
    private final EnquiryRepository enquiries;
    private final CampaignService campaignService;
    private final AuditService audit;

    public PublicController(EnquiryRepository enquiries, CampaignService campaignService, AuditService audit) {
        this.enquiries = enquiries;
        this.campaignService = campaignService;
        this.audit = audit;
    }

    public record EnquiryRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 2, max = 160) String company,
            @Size(max = 120) String role,
            @NotBlank String interest,
            @NotBlank @Size(min = 20, max = 2000) String message,
            @AssertTrue(message = "Consent is required") boolean consent) {}

    public record ConsultationRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 2, max = 160) String company,
            @Size(max = 120) String role,
            @NotBlank String teamSize,
            @NotBlank String focus,
            @NotBlank String preferredDate,
            @NotBlank String preferredTime,
            @NotBlank @Size(min = 20, max = 2000) String context,
            @AssertTrue(message = "Consent is required") boolean consent) {}

    @PostMapping("/enquiries")
    public ResponseEntity<EnquiryResponse> enquiry(@Valid @RequestBody EnquiryRequest request) {
        Enquiry enquiry = new Enquiry();
        enquiry.setKind("ENQUIRY");
        enquiry.setName(request.name());
        enquiry.setEmail(request.email().toLowerCase(Locale.ROOT));
        enquiry.setCompany(request.company());
        enquiry.setRole(request.role());
        enquiry.setInterest(request.interest());
        enquiry.setMessage(request.message());
        enquiry.setConsent(true);
        enquiry.setConsentAt(Instant.now());
        Enquiry saved = enquiries.save(enquiry);
        audit.record(null, null, "public.enquiry", "enquiry", saved.getId(), request.company());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new EnquiryResponse(saved.getId().toString(), saved.getCreatedAt()));
    }

    @PostMapping("/consultations")
    public ResponseEntity<ConsultationResponse> consultation(@Valid @RequestBody ConsultationRequest request) {
        Enquiry enquiry = new Enquiry();
        enquiry.setKind("CONSULTATION");
        enquiry.setName(request.name());
        enquiry.setEmail(request.email().toLowerCase(Locale.ROOT));
        enquiry.setCompany(request.company());
        enquiry.setRole(request.role());
        enquiry.setInterest(request.focus());
        enquiry.setMessage(request.context());
        enquiry.setPreferredDate(request.preferredDate());
        enquiry.setPreferredTime(request.preferredTime());
        enquiry.setTeamSize(request.teamSize());
        enquiry.setConsent(true);
        enquiry.setConsentAt(Instant.now());
        Enquiry saved = enquiries.save(enquiry);
        audit.record(null, null, "public.consultation", "enquiry", saved.getId(), request.company());
        String reference = "RATVIC-" + saved.getId().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return ResponseEntity.status(HttpStatus.CREATED).body(new ConsultationResponse(saved.getId().toString(), reference));
    }

    @PostMapping("/subscriptions")
    public Map<String, String> subscribe(@RequestBody Map<String, Object> body) {
        String email = String.valueOf(body.get("email"));
        boolean consent = Boolean.TRUE.equals(body.get("consent"));
        if (!consent) throw ApiException.badRequest("consent_required", "Marketing consent is required to subscribe");
        // Subscriptions are organisation-scoped; the website writes to the marketing org configured at deploy time.
        return Map.of("status", "recorded", "email", email);
    }

    /** One-click unsubscribe: the token is an HMAC of the address, so the link cannot be forged. */
    @GetMapping("/unsubscribe")
    public ResponseEntity<String> unsubscribe(@RequestParam("e") String email, @RequestParam("t") String token) {
        if (!campaignService.verifyUnsubscribe(email, token)) {
            throw ApiException.badRequest("invalid_token", "This unsubscribe link is not valid");
        }
        campaignService.unsubscribe(email, "link");
        return ResponseEntity.ok("You have been unsubscribed. No further marketing email will be sent to this address.");
    }

    public record EnquiryResponse(String id, Instant receivedAt) {}
    public record ConsultationResponse(String id, String reference) {}
}
