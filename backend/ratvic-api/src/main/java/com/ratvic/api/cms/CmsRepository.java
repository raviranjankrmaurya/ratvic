package com.ratvic.api.cms;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CmsRepository extends JpaRepository<CmsArticle, UUID> {
    Page<CmsArticle> findByOrgIdAndPublishedTrueOrderByPublishedAtDesc(UUID orgId, Pageable pageable);
    Page<CmsArticle> findByOrgIdOrderByCreatedAtDesc(UUID orgId, Pageable pageable);
    Optional<CmsArticle> findByOrgIdAndSlug(UUID orgId, String slug);
}
