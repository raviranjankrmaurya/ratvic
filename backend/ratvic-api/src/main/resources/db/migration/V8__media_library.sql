-- Media library: metadata only. Binaries live in Cloudflare R2 (or local disk in development);
-- neither PostgreSQL nor Redis ever holds image bytes.

create table media_assets (
    id              uuid primary key,
    org_id          uuid          not null references organisations (id) on delete cascade,
    kind            varchar(20)   not null default 'GENERIC',
    title           varchar(200)  not null,
    alt_text        varchar(300)  not null default '',
    folder          varchar(120)  not null default 'library',
    mime_type       varchar(80)   not null,
    size_bytes      bigint        not null,
    width           integer       not null,
    height          integer       not null,
    checksum        varchar(64)   not null,
    status          varchar(20)   not null default 'ACTIVE',
    current_version integer       not null default 1,
    owner_user_id   uuid,
    created_at      timestamptz   not null default now(),
    updated_at      timestamptz   not null default now()
);
create index idx_media_assets_org on media_assets (org_id, status, created_at desc);
create index idx_media_assets_kind on media_assets (org_id, kind);
create index idx_media_assets_folder on media_assets (org_id, folder);

create table media_variants (
    id           uuid primary key,
    org_id       uuid         not null references organisations (id) on delete cascade,
    media_id     uuid         not null references media_assets (id) on delete cascade,
    version      integer      not null,
    format       varchar(10)  not null,
    width        integer      not null,
    height       integer      not null,
    object_key   varchar(400) not null unique,
    size_bytes   bigint       not null,
    is_thumbnail boolean      not null default false,
    checksum     varchar(64)  not null,
    created_at   timestamptz  not null default now(),
    updated_at   timestamptz  not null default now(),
    constraint uq_media_variant unique (media_id, version, format, width)
);
create index idx_media_variants_media on media_variants (org_id, media_id, version);

-- Same tenant isolation as every other table: enabled and forced, keyed on the session tenant.
alter table media_assets enable row level security;
alter table media_assets force row level security;
create policy media_assets_tenant_isolation on media_assets
    using (org_id = ratvic_current_org()) with check (org_id = ratvic_current_org());

alter table media_variants enable row level security;
alter table media_variants force row level security;
create policy media_variants_tenant_isolation on media_variants
    using (org_id = ratvic_current_org()) with check (org_id = ratvic_current_org());
