package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "email_templates")
@Getter
@Setter
public class EmailTemplate extends TenantEntity {
    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String subject;

    @Column(name = "html_body", nullable = false, length = 100_000)
    private String htmlBody;

    @Column(name = "text_body", length = 20_000)
    private String textBody;
}
