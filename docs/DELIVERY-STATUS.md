# Delivery status

Written after the build, not before it. This file states what was executed and verified,
what was written but not executed, and why.

## Verified in this environment

| Area | Check | Result |
| --- | --- | --- |
| Website build | `npm run build -w @ratvic/website` (tsc + vite) | Passes; 22 routes, code-split |
| Customer app build | `npm run build -w @ratvic/customer-app` | Passes |
| Admin console build | `npm run build -w @ratvic/admin-console` | Passes |
| CRM build | `npm run build -w @ratvic/crm` | Passes |
| Front-end tests | `npx vitest run` | 22 tests pass (component, content integrity, validation) |
| Matching engine | Compiled with JDK 21 and executed against a 13-case harness | 13/13 pass (tolerance, arithmetic, determinism, zero-price safety) |
| Rendered output | Headless Chromium screenshots of the built site and the customer app | Captured; no console errors |

## Written but not executed here

The sandbox that produced this repository has no JDK on PATH for a Maven build, no
Maven Central access to resolve Spring dependencies, and no PostgreSQL or Docker daemon.
So the following is source-complete and reviewed, but has **not** been compiled or run:

- `backend/ratvic-api` — Spring Boot application, Flyway migrations, REST controllers.
- JUnit suites: `MatchingEngineTest`, `ApprovalWorkflowTest`, `CampaignConsentTest`,
  `RbacTest`, `TenantIsolationTest` (Testcontainers).
- `infrastructure/docker-compose.yml` stack.
- `e2e/website.spec.ts` Playwright suite (requires the built site plus a browser).

To verify them on a machine with Docker and JDK 21:

```bash
cd backend/ratvic-api && mvn verify          # unit + Testcontainers integration tests
docker compose -f infrastructure/docker-compose.yml up --build
npx playwright install --with-deps chromium && npx playwright test
```

## Known gaps

1. **Console modules.** Projects, CMS authoring, billing and support ticketing have
   schemas or endpoints but no complete console screens. The pages say so rather than
   showing a mock board.
2. **Email templates editor.** Templates are stored and rendered server-side; the visual
   editor described in the brief is not implemented. Campaigns can be created, scheduled,
   sent, retried and measured.
3. **AI extraction.** The `AiGateway` is wired to Spring AI behind a feature flag. With
   `RATVIC_AI_ENABLED=false` (the default) the platform runs deterministic-only, which is
   how every financial path is tested.
4. **Object storage.** A filesystem adapter ships. The S3 adapter is a documented port
   with no implementation, because no bucket was available to test against.
5. **CRM ↔ customer data.** The CRM is scoped per organisation like every other module;
   it does not read customer reconciliation data across tenants.

## Screenshots

Captured from the production build by a headless browser, not from a design file:

- `docs/screenshots/website-home-full.png` — homepage, full page, reduced motion
- `docs/screenshots/website-home-mobile.png` — 390 px viewport
- `docs/screenshots/website-workflow.png` — the reconciliation workflow component
- `docs/screenshots/customer-overview.png` — customer workspace after a real sign-in
- `docs/screenshots/customer-approvals.png` — approval queue, role-gated decisions

The customer screenshots were produced by driving the app in a browser: type credentials,
submit, land on `/overview`, navigate through the sidebar. The run reported zero console
errors.
