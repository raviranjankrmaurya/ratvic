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

@Service
public class AgentService {
    public record AgentRequest(String name, String purpose, String model, List<String> allowedTools,
                               BigDecimal confidenceThreshold) {}

    public record AgentView(UUID id, String name, String purpose, String model, List<String> allowedTools,
                            BigDecimal confidenceThreshold, boolean enabled, UUID ownerUserId, String disabledReason) {}

    public record RunResult(UUID runId, String status, String output, long latencyMs) {}

    @Repository
    public interface AgentRepository extends JpaRepository<AgentConfig, UUID> {
        List<AgentConfig> findByOrgIdOrderByCreatedAtAsc(UUID orgId);
        java.util.Optional<AgentConfig> findByIdAndOrgId(UUID id, UUID orgId);
    }

    @Repository
    public interface RunRepository extends JpaRepository<AgentRun, UUID> {
        List<AgentRun> findTop50ByOrgIdAndAgentIdOrderByCreatedAtDesc(UUID orgId, UUID agentId);
    }

    private final AgentRepository agents;
    private final RunRepository runs;
    private final AiGateway gateway;
    private final AuditService audit;

    public AgentService(AgentRepository agents, RunRepository runs, AiGateway gateway, AuditService audit) {
        this.agents = agents;
        this.runs = runs;
        this.gateway = gateway;
        this.audit = audit;
    }

    @Transactional
    public AgentView create(AgentRequest request, AppUserPrincipal principal) {
        if (!principal.isAdmin()) throw ApiException.forbidden("Only administrators can configure agents");
        UUID orgId = TenantContext.require();
        AgentConfig config = new AgentConfig();
        config.setOrgId(orgId);
        config.setName(request.name());
        config.setPurpose(request.purpose());
        if (request.model() != null && !request.model().isBlank()) config.setModel(request.model());
        config.setAllowedTools(request.allowedTools() == null ? "" : String.join(",", request.allowedTools()));
        if (request.confidenceThreshold() != null) config.setConfidenceThreshold(request.confidenceThreshold());
        config.setOwnerUserId(principal.userId());
        AgentConfig saved = agents.save(config);
        audit.recordCurrent("agent.created", "agent", saved.getId(), saved.getName());
        return toView(saved);
    }

    public List<AgentView> list() {
        UUID orgId = TenantContext.require();
        return agents.findByOrgIdOrderByCreatedAtAsc(orgId).stream().map(this::toView).toList();
    }

    /** Emergency control: takes effect on the next run, no deployment needed. */
    @Transactional
    public AgentView setEnabled(UUID agentId, boolean enabled, String reason, AppUserPrincipal principal) {
        if (!principal.isAdmin()) throw ApiException.forbidden("Only administrators can change agent state");
        UUID orgId = TenantContext.require();
        AgentConfig config = agents.findByIdAndOrgId(agentId, orgId).orElseThrow(() -> ApiException.notFound("Agent"));
        config.setEnabled(enabled);
        config.setDisabledReason(enabled ? null : (reason == null ? "Disabled by administrator" : reason));
        audit.recordCurrent(enabled ? "agent.enabled" : "agent.disabled", "agent", agentId,
                config.getDisabledReason());
        return toView(config);
    }

    @Transactional
    public RunResult run(UUID agentId, String input, String requestedTool, AppUserPrincipal principal) {
        UUID orgId = TenantContext.require();
        AgentConfig config = agents.findByIdAndOrgId(agentId, orgId).orElseThrow(() -> ApiException.notFound("Agent"));
        if (!config.isEnabled()) {
            throw ApiException.conflict("agent_disabled", "This agent is disabled: " + config.getDisabledReason());
        }
        if (requestedTool != null && !config.allowsTool(requestedTool)) {
            throw ApiException.forbidden("Tool '" + requestedTool + "' is not on this agent's allowlist");
        }

        long started = System.currentTimeMillis();
        AgentRun run = new AgentRun();
        run.setOrgId(orgId);
        run.setAgentId(agentId);
        run.setTriggeredBy(principal.userId());
        run.setInput(truncate(input, 4000));
        try {
            String output = gateway.complete(
                    "You are " + config.getName() + ". " + config.getPurpose()
                            + " Never state a financial total you have not been given. Return only the requested structure.",
                    input);
            run.setStatus("SUCCEEDED");
            run.setOutput(truncate(output, 8000));
            run.setLatencyMs(System.currentTimeMillis() - started);
            run.setToolCalls(requestedTool);
            AgentRun saved = runs.save(run);
            audit.recordCurrent("agent.run", "agent", agentId, "status=SUCCEEDED latency=" + run.getLatencyMs() + "ms");
            return new RunResult(saved.getId(), "SUCCEEDED", saved.getOutput(), saved.getLatencyMs());
        } catch (RuntimeException ex) {
            run.setStatus("FAILED");
            run.setErrorMessage(truncate(ex.getMessage(), 1000));
            run.setLatencyMs(System.currentTimeMillis() - started);
            runs.save(run);
            audit.recordCurrent("agent.run_failed", "agent", agentId, ex.getMessage());
            throw ex;
        }
    }

    public List<RunResult> history(UUID agentId) {
        UUID orgId = TenantContext.require();
        return runs.findTop50ByOrgIdAndAgentIdOrderByCreatedAtDesc(orgId, agentId).stream()
                .map(r -> new RunResult(r.getId(), r.getStatus(), r.getOutput(), r.getLatencyMs()))
                .toList();
    }

    private AgentView toView(AgentConfig c) {
        return new AgentView(c.getId(), c.getName(), c.getPurpose(), c.getModel(),
                c.getAllowedTools().isBlank() ? List.of() : List.of(c.getAllowedTools().split(",")),
                c.getConfidenceThreshold(), c.isEnabled(), c.getOwnerUserId(), c.getDisabledReason());
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max);
    }

    /** Exposed for the scheduler/evaluation jobs. */
    public Instant now() { return Instant.now(); }
}
