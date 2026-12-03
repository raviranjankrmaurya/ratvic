package com.ratvic.api.media;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AssetRepository extends JpaRepository<MediaAsset, UUID> {
    Optional<MediaAsset> findByIdAndOrgId(UUID id, UUID orgId);

    Page<MediaAsset> findByOrgIdAndStatusOrderByCreatedAtDesc(UUID orgId, MediaStatus status, Pageable pageable);

    Page<MediaAsset> findByOrgIdAndStatusAndKindOrderByCreatedAtDesc(UUID orgId, MediaStatus status,
                                                                    MediaKind kind, Pageable pageable);

    Page<MediaAsset> findByOrgIdAndStatusAndTitleContainingIgnoreCaseOrderByCreatedAtDesc(
            UUID orgId, MediaStatus status, String title, Pageable pageable);

    long countByOrgIdAndStatus(UUID orgId, MediaStatus status);
}
