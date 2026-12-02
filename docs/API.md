# API surface

Base path `/api/v1`. Bearer token in `Authorization: Bearer <jwt>` unless marked public.
OpenAPI is served at `/v3/api-docs` and Swagger UI at `/swagger-ui/index.html`.

## Auth — public

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create user + organisation + OWNER membership |
| POST | `/auth/login` | Issue access token |
| POST | `/auth/forgot-password` | Send reset link (always 200) |
| POST | `/auth/reset-password` | Consume token, set new password |
| GET | `/auth/me` | Current user, role and organisation |

## Public site

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/public/enquiries` | Contact form; writes a real record |
| POST | `/public/consultations` | Consultation request; returns a reference |
| POST | `/public/subscriptions` | Marketing subscription (consent required) |
| GET | `/public/unsubscribe?e=&t=` | One-click unsubscribe, HMAC-verified |

## Reconciliation

| Method | Path | Role |
| --- | --- | --- |
| POST | `/purchase-orders` | APPROVER+ |
| GET | `/purchase-orders` | any member |
| POST | `/invoices` | any member (ingest + match) |
| GET | `/invoices?status=&page=&size=` | any member |
| GET | `/invoices/{id}` | any member |
| POST | `/invoices/{id}/rematch` | APPROVER+ |
| GET | `/exceptions?status=` | any member |
| POST | `/exceptions/{id}/resolution` | ANALYST+ |
| GET | `/approvals?status=` | any member |
| POST | `/approvals/{id}/decision` | APPROVER+ |
| GET/PUT | `/reconciliation/settings` | read: any; write: ADMIN |

## Everything else

| Method | Path | Role |
| --- | --- | --- |
| POST/GET | `/documents`, `/documents/{id}/content` | write: ANALYST+ |
| GET/POST/PATCH | `/agents`, `/agents/{id}/state`, `/agents/{id}/runs` | read: member; write: ADMIN |
| GET | `/analytics/summary` | member |
| GET | `/audit-logs` | ADMIN |
| GET/POST/PATCH/DELETE | `/organisation`, `/organisation/members…` | ADMIN for writes |
| GET/POST/PATCH | `/crm/{leads,contacts,companies,deals,tasks,activities,proposals}` | ANALYST+ for writes |
| GET/POST | `/campaigns`, `/campaigns/{id}/{schedule,send,retry,stats}` | ADMIN |
| GET/POST | `/cms/articles`, `/cms/articles/{id}/publish` | ADMIN |
| GET | `/admin/{overview,organisations,enquiries,products}` | OWNER |

## Error envelope

```json
{
  "code": "validation_failed",
  "message": "Some fields need attention",
  "errors": { "email": "Enter a valid work email address" },
  "timestamp": "2026-12-01T07:20:00Z",
  "path": "/api/v1/public/enquiries"
}
```

`code` is stable and safe to branch on: `validation_failed`, `unauthenticated`,
`forbidden`, `not_found`, `conflict`, `already_decided`, `duplicate_invoice`,
`agent_disabled`, `rate_limited`, `file_too_large`, `internal_error`.
