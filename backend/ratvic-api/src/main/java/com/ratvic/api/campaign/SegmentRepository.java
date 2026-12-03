package com.ratvic.api.campaign;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SegmentRepository extends JpaRepository<Segment, UUID> {
    List<Segment> findByOrgIdOrderByNameAsc(UUID orgId);
    Optional<Segment> findByIdAndOrgId(UUID id, UUID orgId);
}
