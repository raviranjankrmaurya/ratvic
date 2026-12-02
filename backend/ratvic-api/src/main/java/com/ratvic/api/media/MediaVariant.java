package com.ratvic.api.media;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

/** One generated derivative (format + width) of a media asset at a specific version. */
@Entity
@Table(name = "media_variants",
        uniqueConstraints = @UniqueConstraint(columnNames = {"media_id", "version", "format", "width"}))
@Getter
@Setter
public class MediaVariant extends TenantEntity {

    @Column(name = "media_id", nullable = false)
    private UUID mediaId;

    @Column(nullable = false)
    private int version;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MediaVariantFormat format;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;

    @Column(name = "object_key", nullable = false, unique = true, length = 400)
    private String objectKey;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "is_thumbnail", nullable = false)
    private boolean thumbnail;

    @Column(nullable = false, length = 64)
    private String checksum;
}
