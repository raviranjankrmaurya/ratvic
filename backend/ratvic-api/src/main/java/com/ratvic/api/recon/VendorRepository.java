package com.ratvic.api.recon;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VendorRepository extends JpaRepository<Vendor, UUID> {
    List<Vendor> findByOrgIdOrderByNameAsc(UUID orgId);
    Optional<Vendor> findByOrgIdAndCode(UUID orgId, String code);
    Optional<Vendor> findByIdAndOrgId(UUID id, UUID orgId);
}
