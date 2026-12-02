-- Email marketing: audience, consent, suppression, templates, campaigns and delivery records.

create table email_contacts (
    id             uuid primary key,
    org_id         uuid         not null references organisations (id) on delete cascade,
    email          varchar(255) not null,
    full_name      varchar(255),
    consent        boolean      not null default false,
    consent_at     timestamptz,
    consent_source varchar(200),
    status         varchar(20)  not null default 'ACTIVE',
    tags           varchar(100),
    created_at     timestamptz  not null default now(),
    updated_at     timestamptz  not null default now(),
    constraint uq_email_contact unique (org_id, email)
);
create index idx_email_contacts_sendable on email_contacts (org_id, consent, status);

create table email_suppressions (
    id         uuid primary key,
    org_id     uuid         not null references organisations (id) on delete cascade,
    email      varchar(255) not null,
    reason     varchar(60)  not null,
    created_at timestamptz  not null default now(),
    updated_at timestamptz  not null default now(),
    constraint uq_suppression unique (org_id, email)
);

create table email_templates (
    id         uuid primary key,
    org_id     uuid          not null references organisations (id) on delete cascade,
    name       varchar(160)  not null,
    subject    varchar(255)  not null,
    html_body  text          not null,
    text_body  text,
    created_at timestamptz   not null default now(),
    updated_at timestamptz   not null default now()
);

create table email_segments (
    id          uuid primary key,
    org_id      uuid         not null references organisations (id) on delete cascade,
    name        varchar(160) not null,
    description varchar(500),
    tag_filter  varchar(100),
    created_at  timestamptz  not null default now(),
    updated_at  timestamptz  not null default now()
);

create table email_campaigns (
    id            uuid primary key,
    org_id        uuid         not null references organisations (id) on delete cascade,
    name          varchar(160) not null,
    subject       varchar(255) not null,
    preheader     varchar(255),
    segment_id    uuid         not null references email_segments (id),
    template_id   uuid         not null references email_templates (id),
    status        varchar(20)  not null default 'DRAFT',
    scheduled_at  timestamptz,
    sent_at       timestamptz,
    sent_count    integer      not null default 0,
    failed_count  integer      not null default 0,
    skipped_count integer      not null default 0,
    created_at    timestamptz  not null default now(),
    updated_at    timestamptz  not null default now()
);
create index idx_campaigns_due on email_campaigns (status, scheduled_at);

create table campaign_recipients (
    id                  uuid primary key,
    org_id              uuid         not null references organisations (id) on delete cascade,
    campaign_id         uuid         not null references email_campaigns (id) on delete cascade,
    email               varchar(255) not null,
    status              varchar(30)  not null default 'QUEUED',
    provider_message_id varchar(120),
    error               varchar(500),
    attempts            integer      not null default 0,
    sent_at             timestamptz,
    created_at          timestamptz  not null default now(),
    updated_at          timestamptz  not null default now(),
    constraint uq_campaign_recipient unique (campaign_id, email)
);
create index idx_recipients_campaign_status on campaign_recipients (campaign_id, status);
