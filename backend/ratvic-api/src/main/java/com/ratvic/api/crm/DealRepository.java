package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DealRepository extends JpaRepository<Deal, UUID> {
    Page<Deal> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Optional<Deal> findByIdAndOrgId(UUID id, UUID orgId);
    List<Deal> findByOrgIdAndStage(UUID orgId, DealStage stage);
}
