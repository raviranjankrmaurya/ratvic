-- Internal CRM: companies, contacts, leads, deals, activity, tasks and proposals.

create table crm_companies (
    id             uuid primary key,
    org_id         uuid         not null references organisations (id) on delete cascade,
    name           varchar(255) not null,
    domain         varchar(160),
    industry       varchar(120),
    employee_count integer,
    country        varchar(80) default 'India',
    notes          varchar(1000),
    created_at     timestamptz  not null default now(),
    updated_at     timestamptz  not null default now()
);
create index idx_crm_companies_org on crm_companies (org_id, name);

create table crm_contacts (
    id               uuid primary key,
    org_id           uuid         not null references organisations (id) on delete cascade,
    company_id       uuid         references crm_companies (id) on delete set null,
    full_name        varchar(255) not null,
    email            varchar(255) not null,
    phone            varchar(40),
    role             varchar(120),
    consent_marketing boolean     not null default false,
    created_at       timestamptz  not null default now(),
    updated_at       timestamptz  not null default now()
);
create index idx_crm_contacts_org on crm_contacts (org_id, full_name);

create table crm_leads (
    id              uuid primary key,
    org_id          uuid          not null references organisations (id) on delete cascade,
    company_name    varchar(255)  not null,
    contact_name    varchar(255)  not null,
    email           varchar(255)  not null,
    phone           varchar(40),
    source          varchar(20)   not null default 'INBOUND',
    status          varchar(20)   not null default 'NEW',
    estimated_value numeric(18,2) not null default 0,
    notes           varchar(2000),
    created_at      timestamptz   not null default now(),
    updated_at      timestamptz   not null default now()
);
create index idx_crm_leads_org_status on crm_leads (org_id, status, created_at desc);

create table crm_deals (
    id                 uuid primary key,
    org_id             uuid          not null references organisations (id) on delete cascade,
    title              varchar(255)  not null,
    company_id         uuid          references crm_companies (id) on delete set null,
    primary_contact_id uuid          references crm_contacts (id) on delete set null,
    value              numeric(18,2) not null default 0,
    stage              varchar(30)   not null default 'DISCOVERY',
    probability        integer       not null default 20 check (probability between 0 and 100),
    expected_close     date,
    owner_user_id      uuid,
    created_at         timestamptz   not null default now(),
    updated_at         timestamptz   not null default now()
);
create index idx_crm_deals_org_stage on crm_deals (org_id, stage);

create table crm_activities (
    id           uuid primary key,
    org_id       uuid          not null references organisations (id) on delete cascade,
    type         varchar(20)   not null default 'NOTE',
    summary      varchar(2000) not null,
    subject_type varchar(40),
    subject_id   uuid,
    occurred_at  timestamptz   not null default now(),
    created_at   timestamptz   not null default now(),
    updated_at   timestamptz   not null default now()
);
create index idx_crm_activities_org on crm_activities (org_id, occurred_at desc);

create table crm_tasks (
    id                uuid primary key,
    org_id            uuid         not null references organisations (id) on delete cascade,
    title             varchar(255) not null,
    due_at            timestamptz,
    completed         boolean      not null default false,
    assignee_user_id  uuid,
    related_deal_id   uuid         references crm_deals (id) on delete set null,
    created_at        timestamptz  not null default now(),
    updated_at        timestamptz  not null default now()
);
create index idx_crm_tasks_org on crm_tasks (org_id, completed, due_at);

create table crm_proposals (
    id         uuid primary key,
    org_id     uuid          not null references organisations (id) on delete cascade,
    deal_id    uuid          not null references crm_deals (id) on delete cascade,
    title      varchar(255)  not null,
    amount     numeric(18,2) not null,
    status     varchar(20)   not null default 'DRAFT',
    sent_at    timestamptz,
    decided_at timestamptz,
    created_at timestamptz   not null default now(),
    updated_at timestamptz   not null default now()
);
create index idx_crm_proposals_deal on crm_proposals (org_id, deal_id);
