# Runbook

## Local development

```bash
npm install
npm run dev:website        # 5173
npm run dev:app            # 5174  (customer workspace)
npm run dev:console        # 5175  (administration)
npm run dev:crm            # 5176
```

Front ends read `VITE_API_BASE_URL` (default `http://localhost:8080`) and
`VITE_DATA_MODE` (`api` by default; `mock` uses the in-memory demonstration adapter and
labels itself in the header).

## API

```bash
cd backend/ratvic-api
mvn spring-boot:run                    # needs PostgreSQL and Redis
mvn verify                             # unit + Testcontainers integration tests
```

Flyway applies `db/migration/V1..V7` on start. V7 installs the row-level-security
policies; the application role must **not** be the table owner, or RLS is bypassed — the
compose file's `ratvic` role is the owner, which is fine for local work and must be
corrected for production (see below).

### Production database roles

1. Create `ratvic_app` (used by the API) and `ratvic_owner` (owns the schema).
2. Run migrations as `ratvic_owner`.
3. Grant `ratvic_app` DML on all tables and `USAGE` on sequences, plus `SELECT` on
   `flyway_schema_history`.
4. Confirm `force row level security` is active on tenant tables: as `ratvic_app`,
   `select count(*) from invoices;` with no `ratvic.org_id` set must return `0`.

## Deployment

```bash
docker compose -f infrastructure/docker-compose.yml up --build -d
```

Required environment: `RATVIC_JWT_SECRET` (32+ chars), `RATVIC_DB_*`, `RATVIC_REDIS_*`,
`RATVIC_CORS_ORIGINS`, `RESEND_API_KEY` (email), `RATVIC_AI_API_KEY` +
`RATVIC_AI_ENABLED=true` (extraction). Without the AI key the platform runs
deterministic-only, which is a supported mode.

Health: `GET /actuator/health` returns `{"status":"UP"}`. The container image has a
`HEALTHCHECK` on the same endpoint.

## Uptime monitoring (UptimeRobot)

Use the dedicated probe, not the aggregate health endpoint:

| Setting | Value |
| --- | --- |
| Monitor type | HTTPS |
| URL | `https://api.ratvic.in/ping` (or `https://<service>.onrender.com/ping`) |
| Interval | 5 minutes |
| Keyword | `OK` (optional; the body is exactly `OK`) |
| Expected response | `200`, `Content-Type: text/plain`, `Cache-Control: no-store` |

**Why not `/actuator/health`.** The aggregate health endpoint runs every health indicator,
including the database one, so each probe opens a connection. Neon scales its compute to zero
after a few idle minutes and bills CU-hours only while it runs — a monitor hitting
`/actuator/health` every five minutes keeps waking the database and spends those hours for no
reason. `/ping` answers from the web process alone: no database, no Redis, no authentication, and
it is exempt from rate limiting.

`/actuator/health/liveness` is also safe (the liveness group excludes the database), but `/ping`
is the explicit, stable contract. Readiness (`/actuator/health/readiness`) *does* include the
database — that is correct for the platform load balancer, and wrong for a monitor.

A five-minute probe keeps a free Render instance awake. That is the intended trade: the API stays
warm while the database stays asleep.

## Backups

- PostgreSQL: nightly `pg_dump`, 30-day retention, restore rehearsed quarterly.
- Documents: object storage with versioning; the database holds metadata and hashes only,
  so a restore must reconcile both.
- Audit logs: included in the database backup and excluded from any routine purge.

## Incident: an agent is behaving unexpectedly

1. Disable at the narrowest level: `PATCH /api/v1/agents/{id}/state {"enabled": false, "reason": "..."}`.
2. Identify affected runs: `agent_runs` filtered by agent and time window.
3. Identify downstream effects from `audit_logs` (action `agent.run`).
4. Record the incident with an owner and a corrective action; do not re-enable without an
   evaluation run against the labelled set.
5. If a financial record was touched — it should not have been — treat it as a data
   incident: reconcile against the ERP before the next payment cycle.

## Incident: wrong invoice approved

1. The approval is immutable; do not delete the row.
2. Create a correcting entry: reject the invoice in the finance system, and record the
   correction with `POST /api/v1/exceptions/{id}/resolution` if a new exception applies.
3. Export the evidence pack for the invoice (document, extracted fields, match result,
   approval trail) and attach it to the incident.
4. Root-cause: was it a tolerance that is too loose, an extraction failure that passed the
   confidence floor, or a human error? Each has a different fix.

## Rotating a secret

1. Generate the new value.
2. Update the deployment environment (never a file in git).
3. Restart the API. JWT rotation invalidates existing sessions — users sign in again.
4. Record the rotation in the change log with a date and an owner.

## Rolling back

Images are tagged per release. `docker compose up -d` with the previous tag rolls back the
application. **Migrations do not roll back automatically**: every migration in this project
is additive, so the previous image runs against the newer schema. A destructive migration
requires a written plan and a tested restore.
