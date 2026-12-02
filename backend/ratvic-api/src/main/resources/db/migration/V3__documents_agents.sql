-- Document metadata (bytes live in object storage) and governed agent configuration.

create table documents (
    id           uuid primary key,
    org_id       uuid        not null references organisations (id) on delete cascade,
    file_name    varchar(255) not null,
    content_type varchar(120) not null,
    size_bytes   bigint       not null,
    storage_key  varchar(400) not null unique,
    sha256       varchar(64)  not null,
    kind         varchar(30)  not null default 'OTHER',
    uploaded_by  uuid,
    archived     boolean      not null default false,
    created_at   timestamptz  not null default now(),
    updated_at   timestamptz  not null default now()
);
create index idx_documents_org on documents (org_id, created_at desc);

create table agent_configs (
    id                   uuid primary key,
    org_id               uuid          not null references organisations (id) on delete cascade,
    name                 varchar(160)  not null,
    purpose              varchar(500)  not null,
    model                varchar(80)   not null default 'gpt-4o-mini',
    allowed_tools        varchar(1000) not null default '',
    confidence_threshold numeric(4,3)  not null default 0.800,
    enabled              boolean       not null default true,
    owner_user_id        uuid          not null,
    disabled_reason      varchar(500),
    created_at           timestamptz   not null default now(),
    updated_at           timestamptz   not null default now()
);
create index idx_agents_org on agent_configs (org_id);

create table agent_runs (
    id            uuid primary key,
    org_id        uuid          not null references organisations (id) on delete cascade,
    agent_id      uuid          not null references agent_configs (id) on delete cascade,
    triggered_by  uuid,
    input         varchar(4000) not null,
    output        varchar(8000),
    status        varchar(20)   not null,
    latency_ms    bigint        not null default 0,
    tool_calls    varchar(1000),
    error_message varchar(1000),
    created_at    timestamptz   not null default now(),
    updated_at    timestamptz   not null default now()
);
create index idx_agent_runs_agent on agent_runs (org_id, agent_id, created_at desc);
