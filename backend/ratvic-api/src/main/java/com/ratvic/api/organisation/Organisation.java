package com.ratvic.api.organisation;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "organisations")
@Getter
@Setter
public class Organisation {
    @Id
    private UUID id = UUID.randomUUID();

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrganisationStatus status = OrganisationStatus.ACTIVE;

    @Column(name = "plan_code", nullable = false)
    private String planCode = "GROWTH";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
