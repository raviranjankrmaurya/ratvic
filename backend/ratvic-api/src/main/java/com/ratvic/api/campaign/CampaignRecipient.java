package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "campaign_recipients", uniqueConstraints = @UniqueConstraint(columnNames = {"campaign_id", "email"}))
@Getter
@Setter
public class CampaignRecipient extends TenantEntity {
    @Column(name = "campaign_id", nullable = false)
    private UUID campaignId;

    @Column(nullable = false)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RecipientStatus status = RecipientStatus.QUEUED;

    @Column(name = "provider_message_id")
    private String providerMessageId;

    @Column(length = 500)
    private String error;

    @Column(nullable = false)
    private int attempts = 0;

    @Column(name = "sent_at")
    private Instant sentAt;
}
