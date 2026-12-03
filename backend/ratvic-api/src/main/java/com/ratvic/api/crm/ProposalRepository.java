package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProposalRepository extends JpaRepository<Proposal, UUID> {
    List<Proposal> findByOrgIdAndDealId(UUID orgId, UUID dealId);
    Optional<Proposal> findByIdAndOrgId(UUID id, UUID orgId);
}
