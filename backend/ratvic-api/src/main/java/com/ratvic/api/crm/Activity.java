package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crm_activities")
@Getter
@Setter
public class Activity extends TenantEntity {
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ActivityType type = ActivityType.NOTE;
    @Column(nullable = false, length = 2000)
    private String summary;
    @Column(name = "subject_type")
    private String subjectType;
    @Column(name = "subject_id")
    private UUID subjectId;
    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt = Instant.now();
}
