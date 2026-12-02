package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CrmRepositories {
    interface CompanyRepository extends JpaRepository<Company, UUID> {
        Page<Company> findByOrgIdOrderByNameAsc(UUID orgId, Pageable pageable);
        Optional<Company> findByIdAndOrgId(UUID id, UUID orgId);
        long countByOrgId(UUID orgId);
    }
    interface ContactRepository extends JpaRepository<Contact, UUID> {
        Page<Contact> findByOrgIdOrderByFullNameAsc(UUID orgId, Pageable pageable);
        Optional<Contact> findByIdAndOrgId(UUID id, UUID orgId);
        long countByOrgId(UUID orgId);
    }
    interface LeadRepository extends JpaRepository<Lead, UUID> {
        Page<Lead> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
        Page<Lead> findByOrgIdAndStatusOrderByCreatedAtDesc(UUID orgId, LeadStatus status, Pageable pageable);
        Optional<Lead> findByIdAndOrgId(UUID id, UUID orgId);
        long countByOrgIdAndStatus(UUID orgId, LeadStatus status);
    }
    interface DealRepository extends JpaRepository<Deal, UUID> {
        Page<Deal> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
        Optional<Deal> findByIdAndOrgId(UUID id, UUID orgId);
        List<Deal> findByOrgIdAndStage(UUID orgId, DealStage stage);
    }
    interface ActivityRepository extends JpaRepository<Activity, UUID> {
        Page<Activity> findByOrgIdOrderByOccurredAtDesc(UUID orgId, Pageable pageable);
    }
    interface TaskRepository extends JpaRepository<CrmTask, UUID> {
        Page<CrmTask> findByOrgIdAndCompletedFalseOrderByDueAtAsc(UUID orgId, Pageable pageable);
        Optional<CrmTask> findByIdAndOrgId(UUID id, UUID orgId);
    }
    interface ProposalRepository extends JpaRepository<Proposal, UUID> {
        List<Proposal> findByOrgIdAndDealId(UUID orgId, UUID dealId);
        Optional<Proposal> findByIdAndOrgId(UUID id, UUID orgId);
    }
}
