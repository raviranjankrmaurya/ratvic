package com.ratvic.api.crm;

import com.ratvic.api.common.PageResponse;
import com.ratvic.api.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/crm")
public class CrmController {
    private final CrmService service;

    public CrmController(CrmService service) { this.service = service; }

    @GetMapping("/companies")
    public PageResponse<Company> companies(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.listCompanies(page, size);
    }

    @PostMapping("/companies")
    public ResponseEntity<Company> createCompany(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createCompany(body, CurrentUser.require()));
    }

    @GetMapping("/contacts")
    public PageResponse<Contact> contacts(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.listContacts(page, size);
    }

    @PostMapping("/contacts")
    public ResponseEntity<Contact> createContact(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createContact(body, CurrentUser.require()));
    }

    @GetMapping("/leads")
    public PageResponse<Lead> leads(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
                                    @RequestParam(required = false) LeadStatus status) {
        return service.listLeads(page, size, status);
    }

    @PostMapping("/leads")
    public ResponseEntity<Lead> createLead(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createLead(body, CurrentUser.require()));
    }

    @PatchMapping("/leads/{id}/status")
    public Lead updateLead(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.updateLeadStatus(id, LeadStatus.valueOf(body.get("status")), CurrentUser.require());
    }

    @GetMapping("/deals")
    public PageResponse<Deal> deals(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.listDeals(page, size);
    }

    @PostMapping("/deals")
    public ResponseEntity<Deal> createDeal(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createDeal(body, CurrentUser.require()));
    }

    @PatchMapping("/deals/{id}/stage")
    public Deal moveDeal(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.moveDeal(id, DealStage.valueOf(body.get("stage")), CurrentUser.require());
    }

    @GetMapping("/pipeline")
    public Map<String, Object> pipeline() { return service.pipeline(); }

    @GetMapping("/tasks")
    public PageResponse<CrmTask> tasks(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.openTasks(page, size);
    }

    @PostMapping("/tasks")
    public ResponseEntity<CrmTask> createTask(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createTask(body, CurrentUser.require()));
    }

    @PatchMapping("/tasks/{id}/complete")
    public CrmTask completeTask(@PathVariable UUID id) { return service.completeTask(id, CurrentUser.require()); }

    @GetMapping("/activities")
    public PageResponse<Activity> activities(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.recentActivity(page, size);
    }

    @PostMapping("/activities")
    public ResponseEntity<Activity> logActivity(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.logActivity(body, CurrentUser.require()));
    }

    @PostMapping("/proposals")
    public ResponseEntity<Proposal> createProposal(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createProposal(body, CurrentUser.require()));
    }

    @PatchMapping("/proposals/{id}/status")
    public Proposal setProposalStatus(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.setProposalStatus(id, ProposalStatus.valueOf(body.get("status")), CurrentUser.require());
    }
}
