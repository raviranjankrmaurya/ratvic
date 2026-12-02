package com.ratvic.api.documents;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface DocumentRepository extends JpaRepository<DocumentRecord, UUID> {
    Page<DocumentRecord> findByOrgIdAndArchivedFalseOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Optional<DocumentRecord> findByIdAndOrgId(UUID id, UUID orgId);
}
