package com.ratvic.api.crm;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "crm_companies")
@Getter
@Setter
public class Company extends TenantEntity {
    @Column(nullable = false)
    private String name;
    private String domain;
    private String industry;
    @Column(name = "employee_count")
    private Integer employeeCount;
    private String country = "India";
    @Column(length = 1000)
    private String notes;
}
