package com.ratvic.api.media;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

/**
 * Metadata for one media asset. The binary never lives here — or in Redis — only in object
 * storage (Cloudflare R2). The row's id is the stable media id that content references;
 * replacing the image bumps {@code currentVersion} and leaves the id untouched.
 */
@Entity
@Table(name = "media_assets")
@Getter
@Setter
public class MediaAsset extends TenantEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MediaKind kind = MediaKind.GENERIC;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "alt_text", nullable = false, length = 300)
    private String altText;

    @Column(nullable = false, length = 120)
    private String folder = "library";

    @Column(name = "mime_type", nullable = false, length = 80)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;

    @Column(nullable = false, length = 64)
    private String checksum;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MediaStatus status = MediaStatus.ACTIVE;

    /** Increments on every replacement. Object keys embed it, so URLs change with content. */
    @Column(name = "current_version", nullable = false)
    private int currentVersion = 1;

    @Column(name = "owner_user_id")
    private UUID ownerUserId;
}
