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

public interface CampaignRepository extends JpaRepository<Campaign, UUID> {
    Page<Campaign> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Optional<Campaign> findByIdAndOrgId(UUID id, UUID orgId);
    List<Campaign> findByStatusAndScheduledAtLessThanEqual(CampaignStatus status, Instant at);
}
