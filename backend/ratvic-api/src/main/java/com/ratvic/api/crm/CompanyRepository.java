package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CompanyRepository extends JpaRepository<Company, UUID> {
    Page<Company> findByOrgIdOrderByNameAsc(UUID orgId, Pageable pageable);
    Optional<Company> findByIdAndOrgId(UUID id, UUID orgId);
    long countByOrgId(UUID orgId);
}
