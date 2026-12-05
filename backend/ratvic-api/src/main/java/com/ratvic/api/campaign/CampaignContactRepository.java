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

public interface CampaignContactRepository extends JpaRepository<EmailContact, UUID> {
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
