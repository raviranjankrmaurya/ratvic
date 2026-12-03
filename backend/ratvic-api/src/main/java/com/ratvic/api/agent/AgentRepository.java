package com.ratvic.api.agent;

import com.ratvic.api.audit.AuditService;
import com.ratvic.api.common.ApiException;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.security.AppUserPrincipal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface AgentRepository extends JpaRepository<AgentConfig, UUID> {
    List<AgentConfig> findByOrgIdOrderByCreatedAtAsc(UUID orgId);
    java.util.Optional<AgentConfig> findByIdAndOrgId(UUID id, UUID orgId);
}
