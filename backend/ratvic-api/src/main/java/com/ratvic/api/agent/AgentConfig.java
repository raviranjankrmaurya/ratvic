package com.ratvic.api.agent;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * An agent is a configuration record, not code: role, model, tool allowlist,
 * confidence threshold and a named human owner. Disabling it takes effect on the
 * next run without a deployment.
 */
@Entity
@Table(name = "agent_configs")
@Getter
@Setter
public class AgentConfig extends TenantEntity {
    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 500)
    private String purpose;

    @Column(nullable = false)
    private String model = "gpt-4o-mini";

    /** Comma-separated tool identifiers. An empty list means the agent can call nothing. */
    @Column(name = "allowed_tools", nullable = false, length = 1000)
    private String allowedTools = "";

    @Column(name = "confidence_threshold", nullable = false, precision = 4, scale = 3)
    private BigDecimal confidenceThreshold = new BigDecimal("0.800");

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "owner_user_id", nullable = false)
    private UUID ownerUserId;

    @Column(name = "disabled_reason", length = 500)
    private String disabledReason;

    public boolean allowsTool(String tool) {
        if (allowedTools == null || allowedTools.isBlank()) return false;
        for (String allowed : allowedTools.split(",")) {
            if (allowed.trim().equalsIgnoreCase(tool)) return true;
        }
        return false;
    }
}
