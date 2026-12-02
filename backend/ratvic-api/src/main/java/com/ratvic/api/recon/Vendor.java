package com.ratvic.api.recon;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "vendors", uniqueConstraints = @UniqueConstraint(columnNames = {"org_id", "code"}))
@Getter
@Setter
public class Vendor extends TenantEntity {
    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(name = "gstin")
    private String gstin;

    @Column(nullable = false)
    private boolean active = true;
}
