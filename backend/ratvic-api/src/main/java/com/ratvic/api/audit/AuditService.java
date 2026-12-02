package com.ratvic.api.audit;

import com.ratvic.api.security.AppUserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuditService {
    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) { this.repository = repository; }

    /** Records an action in its own transaction so a later rollback cannot erase the trail. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(UUID orgId, UUID actorId, String action, String entityType, UUID entityId, String detail) {
        try {
            AuditLog entry = new AuditLog();
            entry.setOrgId(orgId);
            entry.setActorId(actorId);
            entry.setActorEmail(currentEmail());
            entry.setAction(action);
            entry.setEntityType(entityType);
            entry.setEntityId(entityId);
            entry.setDetail(detail != null && detail.length() > 2000 ? detail.substring(0, 2000) : detail);
            repository.save(entry);
        } catch (RuntimeException ex) {
            // Audit must never break the business operation, but it must be visible when it fails.
            log.error("Failed to write audit entry action={} entity={}:{}", action, entityType, entityId, ex);
        }
    }

    public void recordCurrent(String action, String entityType, UUID entityId, String detail) {
        UUID orgId = com.ratvic.api.common.TenantContext.orNull();
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        UUID actor = auth != null && auth.getPrincipal() instanceof AppUserPrincipal p ? p.userId() : null;
        record(orgId, actor, action, entityType, entityId, detail);
    }

    private String currentEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof AppUserPrincipal p ? p.email() : "system";
    }
}
