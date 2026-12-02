package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "email_suppressions", uniqueConstraints = @UniqueConstraint(columnNames = {"org_id", "email"}))
@Getter
@Setter
public class SuppressionEntry extends TenantEntity {
    @Column(nullable = false)
    private String email;

    @Column(nullable = false, length = 60)
    private String reason;
}
