package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "crm_contacts")
@Getter
@Setter
public class Contact extends TenantEntity {
    @Column(name = "company_id")
    private UUID companyId;
    @Column(name = "full_name", nullable = false)
    private String fullName;
    @Column(nullable = false)
    private String email;
    private String phone;
    private String role;
    @Column(name = "consent_marketing", nullable = false)
    private boolean consentMarketing = false;
}
