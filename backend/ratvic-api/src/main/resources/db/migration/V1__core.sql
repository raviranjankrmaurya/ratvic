-- RATVIC core: organisations, identity, membership, audit.
create extension if not exists "pgcrypto";

create table organisations (
    id           uuid primary key,
    name         varchar(255) not null,
    slug         varchar(255) not null unique,
    status       varchar(20)  not null default 'ACTIVE',
    plan_code    varchar(40)  not null default 'GROWTH',
    created_at   timestamptz  not null default now()
);

create table user_accounts (
    id              uuid primary key,
    email           varchar(255) not null unique,
    password_hash   varchar(255) not null,
    full_name       varchar(255) not null,
    enabled         boolean      not null default true,
    failed_attempts integer      not null default 0,
    locked_until    timestamptz,
    created_at      timestamptz  not null default now(),
    last_login_at   timestamptz
);
create index idx_user_accounts_email on user_accounts (lower(email));

create table memberships (
    id          uuid primary key,
    org_id      uuid         not null references organisations (id) on delete cascade,
    user_id     uuid         not null references user_accounts (id) on delete cascade,
    email       varchar(255) not null,
    full_name   varchar(255) not null,
    role        varchar(20)  not null default 'VIEWER',
    status      varchar(20)  not null default 'INVITED',
    created_at  timestamptz  not null default now(),
    updated_at  timestamptz  not null default now(),
    constraint uq_membership_org_user unique (org_id, user_id)
);
create index idx_memberships_org on memberships (org_id);
create index idx_memberships_user on memberships (user_id);

create table password_reset_tokens (
    id         uuid primary key,
    user_id    uuid        not null references user_accounts (id) on delete cascade,
    token_hash varchar(64) not null unique,
    expires_at timestamptz not null,
    used_at    timestamptz
);
create index idx_reset_tokens_user on password_reset_tokens (user_id);

-- Append-only audit trail. No update or delete path exists in the application.
create table audit_logs (
    id           uuid primary key,
    org_id       uuid         not null references organisations (id) on delete cascade,
    actor_id     uuid,
    actor_email  varchar(255),
    action       varchar(120) not null,
    entity_type  varchar(60)  not null,
    entity_id    uuid,
    detail       varchar(2000),
    ip_address   varchar(60),
    created_at   timestamptz  not null default now(),
    updated_at   timestamptz  not null default now()
);
create index idx_audit_org_created on audit_logs (org_id, created_at desc);
create index idx_audit_action on audit_logs (org_id, action);
