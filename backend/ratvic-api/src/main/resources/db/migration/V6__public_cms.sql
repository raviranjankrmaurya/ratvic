-- Website enquiries and CMS articles. Enquiries are global: RATVIC is the controller.

create table enquiries (
    id             uuid primary key,
    kind           varchar(20)   not null,
    name           varchar(255)  not null,
    email          varchar(255)  not null,
    company        varchar(255)  not null,
    role           varchar(120),
    interest       varchar(120),
    message        varchar(2000) not null,
    preferred_date varchar(40),
    preferred_time varchar(20),
    team_size      varchar(40),
    consent        boolean       not null default false,
    consent_at     timestamptz   not null default now(),
    status         varchar(20)   not null default 'NEW',
    created_at     timestamptz   not null default now()
);
create index idx_enquiries_created on enquiries (created_at desc);
create index idx_enquiries_kind on enquiries (kind, created_at desc);

create table cms_articles (
    id              uuid primary key,
    org_id          uuid          not null references organisations (id) on delete cascade,
    slug            varchar(200)  not null unique,
    title           varchar(255)  not null,
    category        varchar(80),
    excerpt         varchar(500),
    body            text,
    published       boolean       not null default false,
    published_at    timestamptz,
    reading_minutes integer       not null default 5,
    created_at      timestamptz   not null default now(),
    updated_at      timestamptz   not null default now()
);
create index idx_cms_published on cms_articles (org_id, published, published_at desc);
