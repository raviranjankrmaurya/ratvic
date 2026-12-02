-- Reconciliation: vendors, purchase orders, invoices, deterministic match results,
-- exceptions, approvals and the versioned tolerance policy.

create table vendors (
    id         uuid primary key,
    org_id     uuid         not null references organisations (id) on delete cascade,
    code       varchar(60)  not null,
    name       varchar(255) not null,
    gstin      varchar(20),
    active     boolean      not null default true,
    created_at timestamptz  not null default now(),
    updated_at timestamptz  not null default now(),
    constraint uq_vendor_code unique (org_id, code)
);

create table purchase_orders (
    id          uuid primary key,
    org_id      uuid          not null references organisations (id) on delete cascade,
    reference   varchar(64)   not null,
    vendor_id   uuid          not null references vendors (id),
    currency    varchar(3)    not null default 'INR',
    tax_amount  numeric(18,2) not null default 0,
    order_date  date          not null default current_date,
    status      varchar(20)   not null default 'OPEN',
    created_at  timestamptz   not null default now(),
    updated_at  timestamptz   not null default now(),
    constraint uq_po_reference unique (org_id, reference)
);

create table purchase_order_lines (
    id                uuid primary key,
    purchase_order_id uuid          not null references purchase_orders (id) on delete cascade,
    line_ref          varchar(40)   not null,
    item_code         varchar(80)   not null,
    quantity          numeric(18,4) not null check (quantity > 0),
    unit_price        numeric(18,4) not null check (unit_price >= 0),
    unit              varchar(12)   not null default 'EA',
    received_quantity numeric(18,4) not null default 0
);
create index idx_po_lines_po on purchase_order_lines (purchase_order_id);
create index idx_po_lines_item on purchase_order_lines (item_code);

create table invoices (
    id                    uuid primary key,
    org_id                uuid          not null references organisations (id) on delete cascade,
    reference             varchar(64)   not null,
    vendor_id             uuid          not null references vendors (id),
    purchase_order_id     uuid          references purchase_orders (id),
    document_id           uuid,
    currency              varchar(3)    not null default 'INR',
    stated_total          numeric(18,2) not null default 0,
    stated_tax            numeric(18,2) not null default 0,
    extraction_confidence numeric(4,3)  not null default 1.000,
    status                varchar(20)   not null default 'OPEN',
    received_at           timestamptz   not null default now(),
    created_at            timestamptz   not null default now(),
    updated_at            timestamptz   not null default now(),
    constraint uq_invoice_reference unique (org_id, reference)
);
create index idx_invoices_org_status on invoices (org_id, status, received_at desc);
create index idx_invoices_duplicate on invoices (org_id, vendor_id, reference, stated_total);

create table invoice_lines (
    id         uuid primary key,
    invoice_id uuid          not null references invoices (id) on delete cascade,
    line_ref   varchar(40)   not null,
    item_code  varchar(80)   not null,
    quantity   numeric(18,4) not null check (quantity >= 0),
    unit_price numeric(18,4) not null check (unit_price >= 0),
    line_total numeric(18,2) not null,
    confidence numeric(4,3)  not null default 1.000
);
create index idx_invoice_lines_invoice on invoice_lines (invoice_id);

create table match_records (
    id                uuid primary key,
    org_id            uuid          not null references organisations (id) on delete cascade,
    invoice_id        uuid          not null references invoices (id) on delete cascade,
    purchase_order_id uuid          not null references purchase_orders (id),
    outcome           varchar(20)   not null,
    reason_codes      varchar(1000) not null default '',
    invoice_total     numeric(18,2) not null,
    expected_total    numeric(18,2) not null,
    variance          numeric(18,2) not null,
    summary           varchar(500)  not null,
    rule_version      varchar(64)   not null,
    evaluated_at      timestamptz   not null default now(),
    created_at        timestamptz   not null default now(),
    updated_at        timestamptz   not null default now()
);
create index idx_match_invoice on match_records (org_id, invoice_id, evaluated_at desc);

create table exceptions (
    id              uuid primary key,
    org_id          uuid          not null references organisations (id) on delete cascade,
    invoice_id      uuid          not null references invoices (id) on delete cascade,
    match_record_id uuid          not null references match_records (id) on delete cascade,
    reason_code     varchar(60)   not null,
    detail          varchar(500)  not null,
    amount_at_risk  numeric(18,2) not null default 0,
    status          varchar(20)   not null default 'OPEN',
    assigned_to     uuid,
    resolved_at     timestamptz,
    resolution_note varchar(1000),
    created_at      timestamptz   not null default now(),
    updated_at      timestamptz   not null default now()
);
create index idx_exceptions_org_status on exceptions (org_id, status, created_at);
create index idx_exceptions_invoice on exceptions (invoice_id);

create table approval_requests (
    id                       uuid primary key,
    org_id                   uuid          not null references organisations (id) on delete cascade,
    invoice_id               uuid          not null references invoices (id) on delete cascade,
    match_record_id          uuid          not null references match_records (id),
    amount                   numeric(18,2) not null,
    status                   varchar(20)   not null default 'PENDING',
    requested_by             uuid,
    decided_by               uuid,
    decided_at               timestamptz,
    decision_note            varchar(1000),
    second_approver_required boolean       not null default false,
    second_approver_id       uuid,
    rule_version             varchar(64)   not null default 'v1',
    created_at               timestamptz   not null default now(),
    updated_at               timestamptz   not null default now()
);
create index idx_approvals_org_status on approval_requests (org_id, status, created_at);

create table tolerance_settings (
    id                     uuid primary key,
    org_id                 uuid          not null references organisations (id) on delete cascade,
    price_tolerance_pct    numeric(6,3)  not null default 0.500,
    quantity_tolerance_units numeric(12,4) not null default 0,
    require_receipt        boolean       not null default true,
    amount_tolerance       numeric(12,2) not null default 1.00,
    min_confidence         numeric(4,3)  not null default 0.750,
    second_approver_above  numeric(18,2) not null default 500000.00,
    version                integer       not null default 1,
    created_at             timestamptz   not null default now(),
    updated_at             timestamptz   not null default now()
);
create index idx_tolerance_org_version on tolerance_settings (org_id, version desc);
