# Deploying RATVIC on Render (external Neon + external Redis)

## Topology

The four front ends are deployed on **Vercel**, not Render — see `docs/DEPLOY-VERCEL.md`. This
document covers the API and the external services it talks to.

```
Browser
  ├─ ratvic-website   (Render static)  ─┐
  ├─ ratvic-app       (Render static)  ─┤  VITE_API_BASE_URL (build-time)
  ├─ ratvic-console   (Render static)  ─┤
  └─ ratvic-crm       (Render static)  ─┘
                    │  HTTPS
                    ▼
        ratvic-api (Render web service, Docker)
             ├─ PostgreSQL  → Neon (external, TLS)
             ├─ Redis       → your provider (external, TLS + AUTH)
             └─ documents   → Render persistent disk (/var/ratvic/documents)
```

`render.yaml` declares **no** `databases:` block and **no** `type: redis` service. Every
database and cache value is `sync: false`: Render prompts for it in the dashboard and never
reads it from this repository.

## Step 1 — Neon PostgreSQL

1. Neon console → **Create project** → pick the region closest to your Render region
   (Singapore ↔ `ap-southeast-1` gives the lowest latency).
2. Create a database (for example `ratvic`). Neon creates a role named after your project
   owner — you will use that role, or create a dedicated one:
   ```sql
   CREATE ROLE ratvic_app LOGIN PASSWORD '<strong-password>';
   GRANT CONNECT ON DATABASE ratvic TO ratvic_app;
   ```
3. Copy the **pooled** connection string (host contains `-pooler`). It looks like:
   ```
   postgresql://ratvic_app:PASSWORD@ep-cool-name-123456-pooler.ap-southeast-1.aws.neon.tech/ratvic?sslmode=require
   ```
4. Use that string for `RATVIC_DB_URL`. Pasting it exactly as Neon gives it is fine — the API
   prefixes `jdbc:` when the value starts with `postgresql://` or `postgres://` and logs a warning.
   The explicit JDBC form is still preferred:
   ```
   jdbc:postgresql://ep-cool-name-123456-pooler.ap-southeast-1.aws.neon.tech/ratvic?sslmode=require
   ```
5. Values for Render:

   | Render variable | Value |
   | --- | --- |
   | `RATVIC_DB_URL` | the `jdbc:postgresql://…?sslmode=require` string |
   | `RATVIC_DB_USER` | `ratvic_app` |
   | `RATVIC_DB_PASSWORD` | the role password |
   | `RATVIC_DB_SSLMODE` | `require` (already set in the blueprint) |

Notes that matter:

- **Use the pooled endpoint.** Neon's pooler keeps connection counts sane; the API's pool is
  deliberately small (`RATVIC_DB_POOL_MAX=10`) because the pooler multiplexes.
- **TLS is mandatory** on Neon. `sslmode=require` encrypts the connection. Use `verify-full`
  only if you also mount Neon's CA certificate into the image.
- **Flyway runs on first boot** and creates the schema plus the row-level-security policies.
  The role in `RATVIC_DB_USER` must be able to create tables, or migrations fail at startup.
- Neon's free tier suspends an idle compute. The first request after a suspend takes a few
  seconds while the database resumes — the API's readiness check reports `DOWN` until then,
  which is correct behaviour, not a bug.

## Step 2 — External Redis

Get from your provider: host, port, password, and whether the endpoint is TLS (`rediss://`).

| Render variable | Value |
| --- | --- |
| `RATVIC_REDIS_HOST` | e.g. `eu1-xxx.upstash.io` |
| `RATVIC_REDIS_PORT` | e.g. `6379` (or the TLS port the provider gives) |
| `RATVIC_REDIS_PASSWORD` | provider password |
| `RATVIC_REDIS_USERNAME` | only if the provider issues an ACL username |
| `RATVIC_REDIS_SSL` | `true` for `rediss://` (already `true` in the blueprint) |

If the provider only gives you a URL (`rediss://default:pass@host:6379`), split it:

```bash
node -e "const u=new URL(process.argv[1]);console.log({host:u.hostname,port:u.port,user:decodeURIComponent(u.username),pass:decodeURIComponent(u.password),ssl:u.protocol==='rediss:'})" 'rediss://default:pass@host:6379'
```

**Scope of Redis in this release:** the cache is configured and its health is reported, but
no code path depends on it yet (rate limiting is in-process; see
`security/RateLimitFilter.java`). That is why readiness deliberately excludes Redis — a
provider blip must not take the API out of service. When Redis-backed rate limiting lands,
add `redis` to `management.endpoint.health.group.readiness.include`.

## Step 2b — Cloudflare R2 (media library)

Image and media binaries live in R2. PostgreSQL keeps only metadata, and Redis only caches
the metadata view — no binary is ever stored in either.

1. **Create the bucket** — Cloudflare dashboard → R2 → *Create bucket*, e.g. `ratvic-media`.
   Choose the jurisdiction closest to your Render region (Singapore ↔ APAC).
2. **Create an API token** — R2 → *Manage API tokens* → *Create API token* → permission
   **Object Read & Write**, scoped to that one bucket. Note the **Access Key ID** and
   **Secret Access Key**; the secret is shown once.
3. **Decide how images are served:**
   - **Public domain (recommended)** — connect a custom domain (e.g. `cdn.ratvic.in`) to the
     bucket and set `R2_PUBLIC_BASE_URL=https://cdn.ratvic.in`. Variants are then served
     directly by Cloudflare with a one-year immutable cache. This is what makes the CDN
     useful and keeps the API out of the image path.
   - **Private bucket** — leave `R2_PUBLIC_BASE_URL` empty. The API returns presigned URLs
     (default 15 minutes) for every variant.
4. **Set the Render environment variables:**

   | Variable | Value |
   | --- | --- |
   | `RATVIC_MEDIA_PROVIDER` | `r2` (already in the blueprint) |
   | `R2_ACCOUNT_ID` | Cloudflare account id (R2 → *Account details*) |
   | `R2_BUCKET` | `ratvic-media` |
   | `R2_ACCESS_KEY_ID` | from the API token |
   | `R2_SECRET_ACCESS_KEY` | from the API token |
   | `R2_PUBLIC_BASE_URL` | custom domain, or empty for presigned URLs |

The endpoint is derived as `https://<account-id>.r2.cloudflarestorage.com`; set
`R2_ENDPOINT` only to override it. The API fails fast at startup if `RATVIC_MEDIA_PROVIDER=r2`
and any credential is missing — a misconfigured deploy does not start and then fail on the
first upload.

**Object keys** are `media/{orgId}/{mediaId}/v{version}/{hash}-{width}.{ext}`, so:

- they are immutable, which is why the cache header is `max-age=31536000, immutable`;
- replacing an image writes new keys under a new version, so a CDN never serves stale bytes
  and no purge is required;
- the media id in every content reference never changes.

**AVIF:** variants are generated when the JVM has an AVIF ImageIO writer. This image ships
WEBP out of the box and reports `writableFormats` from `GET /api/v1/media/capabilities`;
AVIF is skipped (and reported) rather than silently missing. To enable it, add an AVIF
ImageIO plugin to the runtime image or switch the encoder in `ImagePipeline`.

**Invoice PDFs are a separate store.** `documents` still uses the API's local disk
(`RATVIC_STORAGE*`), which is why the blueprint keeps the persistent disk. Moving documents
to R2 is a small change behind the existing `DocumentStorage` port and is not done here.

## Step 3 — Deploy the blueprint

1. Render dashboard → **New → Blueprint** → connect this repository.
2. Render shows five services (1 Docker + 4 static). Approve.
3. It prompts for the `sync: false` values:
   - `RATVIC_DB_URL`, `RATVIC_DB_USER`, `RATVIC_DB_PASSWORD`
   - `RATVIC_REDIS_HOST`, `RATVIC_REDIS_PORT`, `RATVIC_REDIS_PASSWORD`,
     `RATVIC_REDIS_USERNAME`
   - `RATVIC_CORS_ORIGINS` (fill after the static sites get their URLs — step 5)
   - `VITE_API_BASE_URL` (one per static site — step 5)
   - `RESEND_API_KEY`, `RATVIC_AI_API_KEY` (optional, may stay blank)
4. `RATVIC_JWT_SECRET` is generated by Render. Do not replace it with a short string: HS256
   requires 32+ characters and the app fails fast otherwise.

## Step 4 — First boot checks

The API's readiness path is `/actuator/health/readiness` (database included, cache
excluded). Liveness is `/actuator/health/liveness` and is what the container `HEALTHCHECK`
uses.

```bash
API=https://ratvic-api.onrender.com

# 1. process + database reachable
curl -s $API/actuator/health/readiness          # {"status":"UP"}

# 2. full component view (db and redis appear here)
curl -s $API/actuator/health | jq .

# 3. schema migrated and security chain alive
curl -s -X POST $API/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"Ops Lead","email":"you@example.com","organisationName":"Demo Org","password":"ChangeMe-12345"}'
# -> accessToken + user; then:
curl -s $API/api/v1/auth/me -H "Authorization: Bearer <token>"
```

`register` returning 201 is the single strongest signal: it proves Neon connectivity, Flyway
migrations, the RLS policies and the security filter chain in one call.

If the database is unreachable the container exits during Flyway rather than serving a
half-broken API — check the deploy log for `FlywayException` or
`PSQLException: The server does not support SSL`.

## Step 5 — Wire the front ends

`VITE_API_BASE_URL` is **baked into the bundle at build time** (Vite inlines `import.meta.env`).
Setting it in the dashboard does nothing until the site is redeployed.

For each of `ratvic-website`, `ratvic-app`, `ratvic-console`, `ratvic-crm`:

1. Settings → Environment → `VITE_API_BASE_URL = https://ratvic-api.onrender.com`.
2. **Manual Deploy → Clear build cache & deploy.**

Then set on the API and redeploy it:

```
RATVIC_CORS_ORIGINS=https://ratvic-website.onrender.com,https://ratvic-app.onrender.com,https://ratvic-console.onrender.com,https://ratvic-crm.onrender.com
```

No trailing slash, no wildcards. A mismatch here shows up in the browser console as a CORS
error and in the API log as a rejected preflight.

Verify in the browser: open the customer app, sign in, and confirm network calls go to the
API host, not `localhost:8080`.

## Step 6 — Preflight from your machine (optional, recommended)

`scripts/preflight.mjs` validates the variable shapes and can attempt real connections:

```bash
node scripts/preflight.mjs --env .env              # validation only, no network
node scripts/preflight.mjs --env .env --connect    # TCP + TLS + AUTH handshake
```

It checks: JDBC URL scheme and `sslmode`, that `sslmode` is not `disable` when the host is
not local, Redis host/port shape, that TLS is on for a non-local Redis host, that
`RATVIC_JWT_SECRET` is at least 32 characters, and that CORS origins have no trailing slash.
`--connect` runs `psql` against the JDBC URL (converted to a libpq URL) and a `PING` over
TLS to Redis. **This has not been run against your Neon/Redis instances** — I have no
credentials — so treat a green result as the first real proof, not a formality.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `PSQLException: The server does not support SSL` | `sslmode` sent to a server without TLS, or the reverse | Neon needs `require`; local compose needs `prefer` |
| `PSQLException: FATAL: password authentication failed` | wrong role/password, or the URL still contains a placeholder | re-copy from Neon; URL-encode special characters in the password |
| Deploy exits with `FlywayException: Unable to obtain connection` | Neon project suspended, or the role lacks CREATE | resume the project; grant the role schema privileges |
| `URL must start with 'jdbc'` | `RATVIC_DB_URL` holds Neon's libpq string unchanged | not fatal any more — the API now prefixes `jdbc:postgresql://` itself and logs a warning. Setting the prefix yourself is still cleaner |
| `UnknownHostException` on the Neon host | used the direct endpoint from a network that only routes the pooler, or a typo in `-pooler` | copy the pooled host exactly |
| API healthy but the site shows CORS errors | `RATVIC_CORS_ORIGINS` missing the site's origin, or trailing slash | exact origins, comma-separated, no slash, redeploy API |
| Site calls `localhost:8080` | `VITE_API_BASE_URL` set after the last build | redeploy the static site with a cleared build cache |
| First request after idle takes ~60 s | Render free web service cold start (+ Neon compute resume) | use a paid instance for demos, or warm it before a call |
| `/actuator/health` shows `redis: DOWN` but API serves | Redis unreachable or TLS/auth wrong | fix credentials; readiness is unaffected by design |
| API will not start: "Media provider is 'r2' but R2_… are not all set" | `RATVIC_MEDIA_PROVIDER=r2` while the bucket credentials are missing | either fill the five storage variables, or set `RATVIC_MEDIA_PROVIDER=local` (the blueprint default) and redeploy |
| Upload returns 500 `no_image_encoder` | no ImageIO writer for the configured formats | keep `RATVIC_MEDIA_FORMATS=WEBP` or add the AVIF plugin |
| Images 403 after upload | bucket is private but `R2_PUBLIC_BASE_URL` is set to a domain that is not connected | either connect the domain or clear the variable to use presigned URLs |
| `No space left` / documents vanish after deploy | disk not attached (free plan) | attach the disk on a paid instance, or implement the S3 adapter |

## What this document does not claim

The blueprint and configuration are committed and reviewed; the **deployment itself has not
been executed from this environment**. This sandbox has no Docker daemon, no Neon or Redis
credentials, and no Maven Central access, so the API image has never been built here. The
first real verification is the `register` call in step 4.

## Media storage: what is required, and what is not

The database (Neon) and the object store are two different services:

- **Neon** stores rows — organisations, invoices, users, media *metadata*. It cannot hold image
  binaries, and this platform deliberately never writes binaries to PostgreSQL.
- **The object store** holds the image and document bytes. It is optional at boot: with
  `RATVIC_MEDIA_PROVIDER=local` the API starts and the media library writes to the container's
  filesystem. That is fine for a demo; on a free instance the files are lost on redeploy, so a
  real bucket is needed before customers upload anything they care about.

Any S3-compatible store works — Cloudflare R2, Supabase Storage, Backblaze B2, MinIO, S3 itself.
Set `R2_ENDPOINT` + `R2_REGION` for providers other than R2.

## Appendix — object storage without a credit card

Cloudflare R2 is the default and the cheapest at scale, but adding it requires a payment method.
If that is not an option, the media adapter speaks plain S3, so any S3-compatible store works.
Two free alternatives:

### Supabase Storage (1 GB free, no card)

1. Create a project at supabase.com (free tier).
2. **Storage → Create bucket** → name it `ratvic-media` → keep it **private**.
3. **Project Settings → Storage → S3 connection** → *New access key*. Note the endpoint,
   region and the access/secret keys.
4. Render environment:

   | Variable | Value |
   | --- | --- |
   | `RATVIC_MEDIA_PROVIDER` | `r2` (the adapter is generic S3) |
   | `R2_ENDPOINT` | `https://<project-ref>.supabase.co/storage/v1/s3` |
   | `R2_REGION` | the region Supabase shows (e.g. `ap-south-1`) |
   | `R2_BUCKET` | `ratvic-media` |
   | `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | from step 3 |
   | `R2_PUBLIC_BASE_URL` | leave empty — the API returns presigned URLs |
   | `RATVIC_MEDIA_STORE_ORIGINAL` | `false` (1 GB fills quickly) |
   | `RATVIC_MEDIA_WIDTHS` | `320,640` on a free Render instance (512 MB RAM) |

   The bucket is private, so every variant URL is a signed URL. That is the same code path as a
   private R2 bucket, no extra work.

### Backblaze B2 (10 GB free)

Same shape: create a bucket, create an application key with read/write on that bucket only, then
set `R2_ENDPOINT=https://s3.<region>.backblazeb2.com`, `R2_REGION=<region>`, `R2_BUCKET`,
and the key pair. B2 may ask for a payment method at signup even for the free allowance.

### What is not free

- **Render persistent disk** (invoice PDFs) exists only on paid instances. On the free instance
  `RATVIC_STORAGE=local` writes to an ephemeral filesystem, so uploaded PDFs disappear on every
  deploy while their metadata rows survive in Neon. Media is unaffected — those bytes are in the
  bucket.
- **Render free instances sleep** after inactivity; the first request afterwards takes ~50 s.
- **Image encoding is RAM-hungry.** 512 MB is workable only with reduced widths, which is why
  the table above sets `RATVIC_MEDIA_WIDTHS=320,640`.
