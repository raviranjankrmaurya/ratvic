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

## Deployment reconfiguration — external Neon + external Redis (2026-12-02)

Render no longer provisions the database or the cache. `render.yaml` declares only the API
(Docker) and the four static sites; PostgreSQL (Neon) and Redis (external provider) are
supplied as prompted `sync: false` variables.

Verified in this environment:

| Check | Result |
| --- | --- |
| `npx vitest run` | 36/36 pass, including 14 new configuration tests |
| `render.yaml` structure | No `databases:` block, no `type: redis`, no `fromDatabase`/`fromService`; 1 Docker + 4 static services |
| `application.yml` parses | Datasource `sslmode` placeholder, Redis `ssl.enabled`/`password`/`username`, readiness group `readinessState,db` |
| Environment contract | Every `${VAR}` the app reads is documented in `.env.example` (except `PORT`, platform-injected); every secret-bearing var is prompted by `render.yaml` |
| Front-end builds | All four build with `VITE_API_BASE_URL` set; the URL is inlined and the `localhost:8080` fallback is tree-shaken out |
| Secret scan of bundles | No credential or connection string in any built asset (the only match was an env var *name* rendered by the console's integration page) |
| `scripts/preflight.mjs` | Valid config → exit 0; 5 deliberate faults → exit 1 with each named; unreachable host with `--connect` → exit 2 with the failure reported |

Not verified — stated plainly:

- **No connection was made to Neon or to a Redis provider.** I have no credentials, so
  `--connect` has only been exercised against a deliberately unreachable host.
- **The API image has not been built.** This sandbox has no Docker daemon and no Maven
  Central access; the Dockerfile change (liveness health check) is reviewed, not executed.
- **No Render deploy was run**, so CORS wiring and the readiness gate are unproven in situ.
  The first real signal is `POST /api/v1/auth/register` returning 201 (step 4 of
  `docs/DEPLOY-RENDER.md`).

### CI is green (run 46927748698)

The first pushes surfaced real defects that local sandbox testing could not. Each was fixed
at the source rather than worked around:

| Failure | Exact error | Fix |
| --- | --- | --- |
| Backend compile | `cannot find symbol: class Valid` in `ReconDtos.java:24` | added `import jakarta.validation.Valid` — `constraints.*` does not include it, and container-element validation (`List<@Valid X>`) needs it |
| Backend compile | `constructor PurchaseOrderLine cannot be applied` / `PurchaseOrder cannot be converted to MatchModels.PurchaseOrder` | the test lives in `com.ratvic.api.recon`, whose JPA entities shadow the engine's value records; replaced the `MatchModels.*` wildcard with single-type imports |
| Backend test | `Could not find a valid Docker environment` (TenantIsolationTest) | `@Testcontainers(disabledWithoutDocker = true)` — the suite now skips where no daemon exists instead of failing. **It is still unrun in this environment; it must be run before a release that touches tenancy.** |
| E2E | `http://localhost:4173 is already used` | workflow started a second preview server; Playwright's `webServer` now owns it |
| E2E | `Installation process exited with code: 100` (`fonts-freefont-ttf`, `fonts-unifont` not found) | runner image is Ubuntu 26.04 where Playwright's `--with-deps` packages no longer exist; the job runs in `mcr.microsoft.com/playwright:v1.65.2-noble` |
| E2E | `expect(locator).toContainText` received `"Engineering work we can show…"` | genuine UI bug: `AnimatedText` emitted non-breaking spaces between words, breaking text search and copy/paste. Spaces are now real text nodes. |

Front-end job: `npx vitest run` (36 tests) plus all four production builds — green.

## Media library — Cloudflare R2 (2026-12-02)

Binaries live in R2; Neon holds metadata; Redis caches the metadata view. No image bytes are
written to PostgreSQL or Redis.

Verified in this environment:

| Check | Result |
| --- | --- |
| Backend compile + tests (CI) | 39 tests pass: `MediaServiceTest` (8) and `R2PresignTest` (3) included |
| Upload pipeline | real image → 3 widths + thumbnail per writable format, original retained |
| Replacement | media id unchanged, version 1 → 2, previous objects deleted, new keys under `/v2/` |
| Deletion | row soft-deleted, every variant object removed, subsequent read 404s |
| Validation | non-image rejected by magic bytes; 21 MB upload rejected before decode |
| Presigning | private bucket → signed URL with `X-Amz-Signature`, secret never present; public base URL bypasses signing |
| Admin Console (browser, mock adapter) | upload → 4 cards become 5, drawer shows id/version/variants, replace → version 2, delete → back to 4; APPROVER sees no delete control |
| Console build | `MediaLibrary` ships as its own 16 kB chunk |

Not verified — stated plainly:

- **No request reached Cloudflare R2.** There are no R2 credentials in this environment, so the
  S3 client and presigner were exercised only as local computations. The first real check is an
  upload through the deployed API with `RATVIC_MEDIA_PROVIDER=r2`.
- **AVIF was never produced.** The runtime has no AVIF ImageIO writer, so the pipeline reports
  it as unwritable and generates WEBP only. This is the designed behaviour, not a failure, but
  it means the AVIF path is unproven.
- **The API image was not built here** (no Docker daemon) — the AWS SDK and WebP plugin are
  proven by the Maven build and tests in CI, not by a container run.

Two UI bugs were found by driving the real browser and are fixed: the modal re-ran its focus
effect on every keystroke (stealing focus to the close button, so typing a space dismissed the
upload dialog), and modal content taller than the viewport had no internal scroll.
