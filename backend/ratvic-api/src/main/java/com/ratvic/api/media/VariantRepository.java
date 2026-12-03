package com.ratvic.api.media;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VariantRepository extends JpaRepository<MediaVariant, UUID> {
    List<MediaVariant> findByOrgIdAndMediaIdOrderByWidthAsc(UUID orgId, UUID mediaId);

    List<MediaVariant> findByOrgIdAndMediaIdAndVersion(UUID orgId, UUID mediaId, int version);

    Optional<MediaVariant> findFirstByOrgIdAndMediaIdAndVersionAndFormatAndWidth(
            UUID orgId, UUID mediaId, int version, MediaVariantFormat format, int width);
}
