package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "email_campaigns")
@Getter
@Setter
public class Campaign extends TenantEntity {
    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String subject;

    private String preheader;

    @Column(name = "segment_id", nullable = false)
    private UUID segmentId;

    @Column(name = "template_id", nullable = false)
    private UUID templateId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CampaignStatus status = CampaignStatus.DRAFT;

    @Column(name = "scheduled_at")
    private Instant scheduledAt;

    @Column(name = "sent_at")
    private Instant sentAt;

    @Column(name = "sent_count", nullable = false)
    private int sentCount = 0;

    @Column(name = "failed_count", nullable = false)
    private int failedCount = 0;

    @Column(name = "skipped_count", nullable = false)
    private int skippedCount = 0;
}
