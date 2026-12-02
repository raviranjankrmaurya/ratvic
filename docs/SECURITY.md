# Security and governance

## Authentication

- Bearer JWT (HS256), 30-minute expiry, issued at `/api/v1/auth/login`.
- Passwords hashed with BCrypt cost 12.
- Five failed attempts lock an account for 15 minutes; the lock is recorded on the user row.
- Password reset stores only the SHA-256 hash of the emailed token, with a two-hour expiry
  and single use.
- The reset endpoint returns the same message whether or not the address exists, so it
  cannot be used to enumerate accounts.

## Authorisation

Five roles, ordered: `OWNER > ADMIN > APPROVER > ANALYST > VIEWER`.

| Capability | OWNER | ADMIN | APPROVER | ANALYST | VIEWER |
| --- | --- | --- | --- | --- | --- |
| View records | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create invoices / documents | ✓ | ✓ | ✓ | ✓ | — |
| Resolve exceptions | ✓ | ✓ | ✓ | ✓ | — |
| Approve / reject | ✓ | ✓ | ✓ | — | — |
| Configure agents, campaigns, tolerances | ✓ | ✓ | — | — | — |
| Invite members, change roles | ✓ | ✓ | — | — | — |
| Platform administration (console) | ✓ | — | — | — | — |

Enforcement is server-side in three places: `CurrentUser.require*()` in controllers,
`AppUserPrincipal` capability checks in services, and `Role.atLeast()` for ordering. The
front end hides controls for usability only — hiding a button is not a control.

Segregation of duties is enforced in `ReconciliationService.decide`: a requester cannot
approve their own request, and above the configured amount a **second, different**
approver must confirm.

## Tenant isolation

Two independent controls, both tested:

1. **Query layer.** Every repository finder is organisation-scoped by signature
   (`findByIdAndOrgId`, `findByOrgIdAndStatus…`). There is no `findAll()` in a tenant module.
2. **Database.** PostgreSQL row-level security is enabled and forced on all 26
   tenant-scoped tables. `TenantRlsAspect` sets `ratvic.org_id` per transaction; the policy
   compares it to the row. A query that forgets its filter returns zero rows.

`TenantIsolationTest` (Testcontainers) proves both: a scoped finder cannot read another
tenant's invoice, an unscoped `select count(*)` returns zero, and a cross-tenant insert is
rejected.

## Audit

- Append-only table; `UPDATE` and `DELETE` are revoked from the application role.
- Entries are written in a separate transaction (`REQUIRES_NEW`) so a later rollback
  cannot erase the trail.
- Recorded: logins, registrations, invoices ingested and re-matched, exceptions resolved,
  approvals and rejections, tolerance changes, agent creation/state/runs, document
  upload/download, campaign creation/send/retry, membership changes.
- Each approval entry includes the rule version that produced the decision.

## AI controls

| Risk | Control |
| --- | --- |
| Prompt injection from a document | Document text passed as data; instructions inside content ignored; **tool allowlist** means there is nothing to reach |
| Unbounded action | Typed outputs only; no free-form text becomes an action |
| Financial error | Model output never reaches a total, a match decision or a permission check |
| Silent low confidence | Per-field confidence; below threshold routes to `REVIEW` |
| Runaway cost | Token ceiling per run, model pinned per agent, temperature 0 |
| Misbehaving agent | Disable at agent, organisation or platform level, with a recorded reason |
| Data leaving the network | Feature flag (`RATVIC_AI_ENABLED`); the gateway is a port, so a self-hosted model is a swap |

## Media uploads

| Risk | Control |
| --- | --- |
| Disguised file (`.exe` renamed `.png`) | type decided by magic bytes, never the declared content type |
| Oversized payload | 20 MB cap at the servlet and again in the service; 8000 px dimension cap |
| Decompression bomb | dimension cap is checked after decode, before any variant is generated |
| Path traversal | object keys are generated server-side from UUIDs; the local adapter also rejects keys escaping its root |
| Cross-tenant read | every query is organisation-scoped and RLS applies to `media_assets` / `media_variants` |
| Credential leakage | R2 keys stay in the API process; the browser only ever sees presigned or public URLs |
| Unauthorised write | upload/replace require ANALYST+, delete requires ADMIN, enforced in the service |
| Orphaned objects | replacement deletes the previous version's objects after the new ones are stored |

## Secrets

- Read from the environment (`RATVIC_JWT_SECRET`, `RESEND_API_KEY`, `RATVIC_AI_API_KEY`,
  database credentials). Never compiled into a bundle, never returned by an endpoint.
- The console's integration screen shows the *variable names* a connector needs, never
  values.
- `.env` is git-ignored; `infrastructure/.env.example` documents the shape only.

## Transport and input

- CORS restricted to the four known origins, credentials disabled (bearer tokens, not cookies).
- CSRF disabled deliberately: stateless bearer API, no cookie session to forge.
- Per-address rate limiting in front of authentication (Redis-backed for multiple instances).
- Bean Validation on every request body; Zod on the client with the same rules.
- Uploads: type allowlist (PDF, PNG, JPEG, WebP), 20 MB cap, SHA-256 fingerprint, path
  traversal rejected by the storage adapter, tenant check on every download.
- Errors return a uniform envelope with no stack traces; unexpected errors are logged with
  a correlation id and reported to the client as a generic message.

## What is not claimed

No certification (SOC 2, ISO 27001) is claimed, because none has been audited. Controls
are mapped to common expectations and can support your assessment; they are not a
substitute for one.
