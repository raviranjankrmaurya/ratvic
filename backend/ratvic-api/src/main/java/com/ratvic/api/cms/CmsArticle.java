package com.ratvic.api.cms;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "cms_articles")
@Getter
@Setter
public class CmsArticle extends TenantEntity {
    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String title;

    private String category;

    @Column(length = 500)
    private String excerpt;

    @Column(length = 200_000)
    private String body;

    @Column(nullable = false)
    private boolean published = false;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "reading_minutes", nullable = false)
    private int readingMinutes = 5;
}
