package com.ratvic.api.campaign;

import com.ratvic.api.common.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "email_segments")
@Getter
@Setter
public class Segment extends TenantEntity {
    @Column(nullable = false)
    private String name;

    @Column(length = 500)
    private String description;

    /** Only consenting, active contacts are ever selectable — enforced in the query, not here. */
    @Column(name = "tag_filter")
    private String tagFilter;
}
