package com.ratvic.api.campaign;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/campaigns")
public class CampaignController {
    private final CampaignService service;

    public CampaignController(CampaignService service) { this.service = service; }

    @GetMapping
    public PageResponse<Campaign> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.list(page, size);
    }

    @PostMapping
    public ResponseEntity<Campaign> create(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(body, CurrentUser.require()));
    }

    @PostMapping("/{id}/schedule")
    public Campaign schedule(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.schedule(id, Instant.parse(body.get("scheduledAt")), CurrentUser.require());
    }

    @PostMapping("/{id}/send")
    public Map<String, Object> send(@PathVariable UUID id) {
        CurrentUser.requireAdmin();
        return service.send(id);
    }

    @PostMapping("/{id}/retry")
    public Map<String, Object> retry(@PathVariable UUID id) {
        CurrentUser.requireAdmin();
        return service.retryFailures(id);
    }

    @GetMapping("/{id}/stats")
    public Map<String, Object> stats(@PathVariable UUID id) { return service.stats(id); }
}
