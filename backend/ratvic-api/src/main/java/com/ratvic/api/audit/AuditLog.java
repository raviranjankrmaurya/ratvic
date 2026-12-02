package com.ratvic.api.audit;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

/**
 * Append-only. There is no update or delete path in the application, and the
 * migration revokes UPDATE/DELETE from the application role for this table.
 */
@Entity
@Table(name = "audit_logs")
@Getter
@Setter
public class AuditLog extends TenantEntity {
    @Column(name = "actor_id")
    private UUID actorId;

    @Column(name = "actor_email")
    private String actorEmail;

    @Column(nullable = false)
    private String action;

    @Column(name = "entity_type", nullable = false)
    private String entityType;

    @Column(name = "entity_id")
    private UUID entityId;

    @Column(length = 2000)
    private String detail;

    @Column(name = "ip_address")
    private String ipAddress;
}
