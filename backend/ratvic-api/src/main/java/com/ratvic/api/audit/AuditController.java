package com.ratvic.api.audit;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.common.TenantContext;
import com.ratvic.api.security.CurrentUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditController {
    private final AuditLogRepository repository;

    public AuditController(AuditLogRepository repository) { this.repository = repository; }

    public record AuditEntryView(UUID id, Instant at, String actorEmail, String action, String entityType,
                                 UUID entityId, String detail) {}

    @GetMapping
    public PageResponse<AuditEntryView> list(@RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "25") int size,
                                             @RequestParam(required = false) String action) {
        CurrentUser.requireAdmin();
        UUID orgId = TenantContext.require();
        var pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        var result = (action == null || action.isBlank())
                ? repository.findByOrgIdOrderByCreatedAtDesc(orgId, pageable)
                : repository.findByOrgIdAndActionContainingIgnoreCaseOrderByCreatedAtDesc(orgId, action, pageable);
        return PageResponse.of(result, a -> new AuditEntryView(a.getId(), a.getCreatedAt(), a.getActorEmail(),
                a.getAction(), a.getEntityType(), a.getEntityId(), a.getDetail()));
    }
}
