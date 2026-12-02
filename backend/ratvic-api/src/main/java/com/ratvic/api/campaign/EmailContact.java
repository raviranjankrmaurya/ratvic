package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "email_contacts", uniqueConstraints = @UniqueConstraint(columnNames = {"org_id", "email"}))
@Getter
@Setter
public class EmailContact extends TenantEntity {
    @Column(nullable = false)
    private String email;

    @Column(name = "full_name")
    private String fullName;

    /** Consent is an explicit, dated, attributable record — not a checkbox default. */
    @Column(nullable = false)
    private boolean consent = false;

    @Column(name = "consent_at")
    private Instant consentAt;

    @Column(name = "consent_source", length = 200)
    private String consentSource;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContactStatus status = ContactStatus.ACTIVE;

    @Column(length = 100)
    private String tags;
}
