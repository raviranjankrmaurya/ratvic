# Architecture

## Shape

```
Browser ── HTTPS ──> Spring Boot API ──> PostgreSQL (RLS)
                              │            Redis (cache, rate limits)
                              │            Object storage (documents)
                              └──> Model provider (optional, feature-flagged)
                              └──> Resend (email delivery)
```

Four front ends share one design system and one typed API client. The API is a **modular
monolith**: a single deployable, with modules separated by package and by explicit
service boundaries.

## Why a modular monolith

The workload is transactional and highly relational: an invoice, its lines, a purchase
order, a receipt, a match record, exceptions, approvals and an audit entry that must stay
consistent. Distributing those writes across services would buy nothing and cost
distributed transactions.

Extraction, however, is the one genuinely asynchronous, failure-prone, externally
dependent step. It is therefore behind a port (`AiGateway`) with its own timeouts,
fallbacks and audit, so it can be extracted into a worker later without touching the
financial path.

If a real scaling requirement appears — for example model throughput dominating
latency — the extraction module is the first thing to move out. That is a documented
sequence, not a rewrite.

## Modules

| Package | Responsibility | Tenant-scoped |
| --- | --- | --- |
| `auth` | Registration, login, password reset, lockout, JWT issue | No (global identity) |
| `organisation` | Organisations, memberships, roles, invitations | Yes |
| `recon` | Vendors, POs, invoices, matching, exceptions, approvals, tolerances | Yes |
| `documents` | Upload, hashing, immutable storage, authorised download | Yes |
| `agent` | Agent configuration, tool allowlists, runs, emergency disable | Yes |
| `campaign` | Audience, consent, suppression, templates, campaigns, delivery records | Yes |
| `crm` | Leads, contacts, companies, deals, activities, tasks, proposals | Yes |
| `cms` | Articles and publication state | Yes |
| `audit` | Append-only audit trail | Yes |
| `analytics` | Operational metrics computed from stored rows | Yes |
| `publicapi` | Website enquiries, consultations, unsubscribe | Mixed (enquiries are global) |
| `admin` | Platform reads that cross organisations, OWNER only | No by design |

## The reconciliation path

```
upload → extract (AI, probabilistic) → validate (deterministic) → match (deterministic)
      → exceptions (reason codes) → approval (human, role-checked) → audit
```

The matching engine (`recon/engine/MatchingEngine.java`) is a plain Java class with no
Spring, no database and no model dependency. Given a purchase order, an invoice, a receipt
and a tolerance policy it returns the same result every time. It is unit-tested directly
and has been executed against a 13-case harness.

**The rule:** a language model may read a document and draft an explanation. It may not
compute a total, decide a match, or grant a permission.

## Data model

Every tenant-scoped table carries `org_id`, `created_at` and `updated_at` (`TenantEntity`
in the API, `org_id` plus RLS policy in the database). Key relationships:

```
organisations 1─n memberships n─1 user_accounts
organisations 1─n vendors 1─n purchase_orders 1─n purchase_order_lines
organisations 1─n invoices 1─n invoice_lines
invoices 1─1 match_records 1─n exceptions
match_records 1─1 approval_requests
organisations 1─n tolerance_settings (versioned, append-only)
```

Tolerance policies are **append-only and versioned**. A match record stores the hash of the
policy that produced it, so a decision made in March can be explained in December.

## Media library

```
Admin Console ── multipart ──> API ── validate (magic bytes, size, dimensions)
                                 │
                                 ├── ImagePipeline: crop → resize → encode WEBP (+AVIF if available)
                                 ├── PostgreSQL: media_assets + media_variants (metadata only)
                                 ├── Cloudflare R2: originals and every variant
                                 └── Redis: short-lived metadata view cache (evicted on write)
```

Three properties make the library safe to embed in content:

1. **Stable ids.** Content references `media_assets.id`. Replacing the bytes increments
   `current_version` and writes new object keys; the id never changes.
2. **Immutable, versioned keys.** `media/{org}/{id}/v{n}/{hash}-{w}.{ext}` cannot be served
   stale, so variants ship with `Cache-Control: max-age=31536000, immutable` and a
   replacement needs no CDN purge.
3. **Binaries out of the database.** PostgreSQL holds keys, MIME type, dimensions, size,
   checksum, alt text and ownership. Redis holds a five-minute view cache. Neither holds
   image bytes.

Uploads are validated by magic bytes rather than the declared content type, capped by size
and dimension, and every write is audited. Deletion soft-deletes the row and removes the
objects; the audit entry records who removed what.

## Front-end architecture

- **Routing** — `react-router-dom`, every route lazily loaded and code-split.
- **Server state** — TanStack Query with a 15-second stale time; no global store, because
  there is no client state worth centralising.
- **Forms** — React Hook Form + Zod, with the same Zod schemas the API validates against.
- **Styling** — Tailwind with a single shared preset; no component reaches past the tokens.
- **Motion** — Framer Motion for reveals and transitions; GSAP is not used, because no
  scroll-linked timeline in this product justifies the second library.

## Failure design

| Failure | Behaviour |
| --- | --- |
| Model provider down | Extraction queue holds the document; the workflow does not guess |
| ERP write fails | Idempotency key prevents a duplicate; the step is retried and then dead-lettered |
| Email provider fails | Recipient row records `FAILED` with the error; retry runs up to three attempts |
| Duplicate invoice | Rejected at ingest on vendor + reference + amount before extraction runs |
| Ambiguous match | Routed to `REVIEW` with a reason code, never auto-approved |
