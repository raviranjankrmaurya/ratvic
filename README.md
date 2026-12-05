# RATVIC

Governed AI operations infrastructure. **Build. Integrate. Automate. Govern.**

A monorepo containing four applications, a shared design system, a typed API client and a
Spring Boot backend:

| Surface | Path | Purpose |
| --- | --- | --- |
| Corporate website | `apps/website` | ratvic.in — 22 routes, editorial design, real content |
| Customer application | `apps/customer-app` | app.ratvic.in — reconciliation, approvals, documents, agents, audit |
| Administration console | `apps/admin-console` | console.ratvic.in — organisations, products, agents, security posture |
| CRM | `apps/crm` | crm.ratvic.in — leads, deals, proposals, consent-aware email campaigns |
| API | `backend/ratvic-api` | Spring Boot 3 / Java 21 modular monolith, PostgreSQL + Flyway |
| Design system | `packages/design-tokens`, `packages/ui` | Tokens, Tailwind preset and the component library |
| Shared logic | `packages/types`, `packages/validation`, `packages/api-client` | Domain types, Zod schemas, REST client |

## Quick start

```bash
npm install

npm run dev:website     # http://localhost:5173
npm run dev:app         # http://localhost:5174
npm run dev:console     # http://localhost:5175
npm run dev:crm         # http://localhost:5176
```

The front ends call `VITE_API_BASE_URL` (default `http://localhost:8080`). To explore the
three product surfaces without a database, run them with the demonstration adapter:

```bash
VITE_DATA_MODE=mock npm run dev:app
```

Every screen labels the mode (`Demo data` in the header). Production builds must use
`VITE_DATA_MODE=api`.

### Full stack

```bash
cp infrastructure/.env.example infrastructure/.env   # set RATVIC_JWT_SECRET
docker compose -f infrastructure/docker-compose.yml up --build
```

The API applies its Flyway migrations on start, including the row-level-security
policies. `infrastructure/seed-demo.sql` adds a fictional organisation if you want data
to look at immediately.

## Deployment

`render.yaml` is a Render Blueprint for the API (Docker) only. The four front ends deploy to
Vercel, each with its own `vercel.json` (`docs/DEPLOY-VERCEL.md`).
**PostgreSQL and Redis are external services** — Neon and your own Redis provider — and are
wired in through prompted (`sync: false`) environment variables. No database or cache is
provisioned by Render, and no credential is stored in this repository.

Before deploying, validate the environment contract:

```bash
cp infrastructure/.env.example infrastructure/.env    # fill in Neon + Redis values
npm run preflight                                     # shape validation, no network
npm run preflight:connect                             # also test TLS + auth reachability
```

Steps, every environment variable, troubleshooting and the free-tier caveats are in
`docs/DEPLOY-RENDER.md`.

## Verification

```bash
npx vitest run                 # component, content-integrity and validation tests
npm run build                  # typecheck + production build for all four surfaces
cd backend/ratvic-api && mvn verify
npx playwright test            # end-to-end, needs the built site
```

## What is real, and what is not

`docs/DELIVERY-STATUS.md` is the honest ledger: which parts were executed and verified in
the build environment, which were written but not compiled there, and which features are
deliberately incomplete. Read it before evaluating the project.

Two policies are enforced in code rather than promised in prose:

- **No automated payment release.** Approvals are recorded server-side; the platform never
  generates a payment instruction.
- **No invented credentials.** Case studies are labelled `Concept Project` or
  `Product Demonstration`, and no client name, logo or performance figure is published.

## Documentation

- `docs/ARCHITECTURE.md` — module boundaries, data model, why a modular monolith
- `docs/SECURITY.md` — authentication, RBAC, tenant isolation, audit, AI controls
- `docs/ASSETS.md` — image manifest with licences and attribution
- `docs/CONTENT-GOVERNANCE.md` — what may and may not be published
- `docs/RUNBOOK.md` — local run, migrations, incident and disable procedures
- `docs/DEPLOY-RENDER.md` — Render API: blueprint, environment variables, free-tier caveats
- `docs/DEPLOY-VERCEL.md` — Vercel front ends: projects, build-time variables, custom domains
- `docs/DOMAINS.md` — ratvic.in DNS on GoDaddy, apex/www, TLS, email records
- `docs/AUTH.md` — password and Clerk SSO side by side, identity linking, what is not automated
- `docs/DELIVERY-STATUS.md` — verified vs unverified, and known gaps

## Licence

Proprietary. All rights reserved. Photography licences are listed in `docs/ASSETS.md`.
