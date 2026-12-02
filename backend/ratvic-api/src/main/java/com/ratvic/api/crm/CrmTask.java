package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crm_tasks")
@Getter
@Setter
public class CrmTask extends TenantEntity {
    @Column(nullable = false)
    private String title;
    @Column(name = "due_at")
    private Instant dueAt;
    @Column(nullable = false)
    private boolean completed = false;
    @Column(name = "assignee_user_id")
    private UUID assigneeUserId;
    @Column(name = "related_deal_id")
    private UUID relatedDealId;
}
