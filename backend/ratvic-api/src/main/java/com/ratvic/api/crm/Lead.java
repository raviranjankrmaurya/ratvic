package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "crm_leads")
@Getter
@Setter
public class Lead extends TenantEntity {
    @Column(name = "company_name", nullable = false)
    private String companyName;
    @Column(name = "contact_name", nullable = false)
    private String contactName;
    @Column(nullable = false)
    private String email;
    private String phone;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadSource source = LeadSource.INBOUND;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadStatus status = LeadStatus.NEW;
    @Column(name = "estimated_value", precision = 18, scale = 2)
    private BigDecimal estimatedValue = BigDecimal.ZERO;
    @Column(length = 2000)
    private String notes;
}
