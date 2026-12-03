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

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, UUID> {
    Optional<PurchaseOrder> findByIdAndOrgId(UUID id, UUID orgId);
    Optional<PurchaseOrder> findByOrgIdAndReference(UUID orgId, String reference);
    Page<PurchaseOrder> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
}
