package com.ratvic.api.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<CrmTask, UUID> {
    Page<CrmTask> findByOrgIdAndCompletedFalseOrderByDueAtAsc(UUID orgId, Pageable pageable);
    Optional<CrmTask> findByIdAndOrgId(UUID id, UUID orgId);
}
