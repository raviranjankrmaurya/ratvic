package com.ratvic.api.agent;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

/** Every execution is recorded: prompt, output, latency and outcome. */
@Entity
@Table(name = "agent_runs")
@Getter
@Setter
public class AgentRun extends TenantEntity {
    @Column(name = "agent_id", nullable = false)
    private UUID agentId;

    @Column(name = "triggered_by")
    private UUID triggeredBy;

    @Column(nullable = false, length = 4000)
    private String input;

    @Column(length = 8000)
    private String output;

    @Column(nullable = false)
    private String status;

    @Column(name = "latency_ms", nullable = false)
    private long latencyMs;

    @Column(name = "tool_calls", length = 1000)
    private String toolCalls;

    @Column(name = "error_message", length = 1000)
    private String errorMessage;
}
