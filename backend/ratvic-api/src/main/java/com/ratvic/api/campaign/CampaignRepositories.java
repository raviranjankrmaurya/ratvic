package com.ratvic.api.campaign;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CampaignRepositories {
    interface ContactRepository extends JpaRepository<EmailContact, UUID> {
        Page<EmailContact> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
        Optional<EmailContact> findByOrgIdAndEmailIgnoreCase(UUID orgId, String email);
        long countByOrgIdAndConsentTrueAndStatus(UUID orgId, ContactStatus status);

        @Query("""
               select c from EmailContact c
               where c.orgId = :orgId and c.consent = true and c.status = com.ratvic.api.campaign.ContactStatus.ACTIVE
                 and (:tag is null or c.tags like concat('%', :tag, '%'))
               """)
        List<EmailContact> findSendable(@Param("orgId") UUID orgId, @Param("tag") String tag);
    }

    interface SuppressionRepository extends JpaRepository<SuppressionEntry, UUID> {
        boolean existsByOrgIdAndEmailIgnoreCase(UUID orgId, String email);
        Optional<SuppressionEntry> findByOrgIdAndEmailIgnoreCase(UUID orgId, String email);
    }

    interface TemplateRepository extends JpaRepository<EmailTemplate, UUID> {
        List<EmailTemplate> findByOrgIdOrderByCreatedAtDesc(UUID orgId);
        Optional<EmailTemplate> findByIdAndOrgId(UUID id, UUID orgId);
    }

    interface SegmentRepository extends JpaRepository<Segment, UUID> {
        List<Segment> findByOrgIdOrderByNameAsc(UUID orgId);
        Optional<Segment> findByIdAndOrgId(UUID id, UUID orgId);
    }

    interface CampaignRepository extends JpaRepository<Campaign, UUID> {
        Page<Campaign> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
        Optional<Campaign> findByIdAndOrgId(UUID id, UUID orgId);
        List<Campaign> findByStatusAndScheduledAtLessThanEqual(CampaignStatus status, Instant at);
    }

    interface RecipientRepository extends JpaRepository<CampaignRecipient, UUID> {
        List<CampaignRecipient> findByCampaignId(UUID campaignId);
        List<CampaignRecipient> findByCampaignIdAndStatus(UUID campaignId, RecipientStatus status);
        long countByCampaignIdAndStatus(UUID campaignId, RecipientStatus status);
    }
}
