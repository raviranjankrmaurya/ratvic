package com.ratvic.api.publicapi;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** A website enquiry or consultation request. Global (not tenant-scoped): RATVIC is the controller. */
@Entity
@Table(name = "enquiries")
@Getter
@Setter
public class Enquiry {
    @Id
    private UUID id = UUID.randomUUID();

    @Column(nullable = false, length = 20)
    private String kind;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String company;

    private String role;
    private String interest;

    @Column(nullable = false, length = 2000)
    private String message;

    @Column(name = "preferred_date")
    private String preferredDate;

    @Column(name = "preferred_time")
    private String preferredTime;

    @Column(name = "team_size")
    private String teamSize;

    @Column(nullable = false)
    private boolean consent;

    @Column(name = "consent_at", nullable = false)
    private Instant consentAt;

    @Column(nullable = false)
    private String status = "NEW";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
