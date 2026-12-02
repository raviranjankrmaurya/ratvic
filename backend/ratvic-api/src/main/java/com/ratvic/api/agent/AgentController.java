package com.ratvic.api.agent;

import com.ratvic.api.security.CurrentUser;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/agents")
public class AgentController {
    private final AgentService service;

    public AgentController(AgentService service) { this.service = service; }

    @GetMapping
    public List<AgentService.AgentView> list() { return service.list(); }

    @PostMapping
    public AgentService.AgentView create(@RequestBody AgentService.AgentRequest request) {
        return service.create(request, CurrentUser.require());
    }

    @PatchMapping("/{id}/state")
    public AgentService.AgentView setState(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        String reason = body.get("reason") == null ? null : String.valueOf(body.get("reason"));
        return service.setEnabled(id, enabled, reason, CurrentUser.require());
    }

    @PostMapping("/{id}/runs")
    public AgentService.RunResult run(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.run(id, body.getOrDefault("input", ""), body.get("tool"), CurrentUser.require());
    }

    @GetMapping("/{id}/runs")
    public List<AgentService.RunResult> history(@PathVariable UUID id) { return service.history(id); }
}
