# Deploying the four front ends on Vercel

The API lives on Render (`docs/DEPLOY-RENDER.md`). The four static front ends live on Vercel.
Nothing secret is ever configured on Vercel: every key (database, Redis, R2, JWT, Resend,
model access) belongs to the Render service only.

## Projects

Create **four** Vercel projects from the same repository. Each has its own `vercel.json` in
the app directory, so the settings below are already correct once you point Vercel at the
repository root.

| Vercel project | App directory (has `vercel.json`) | Build command | Output |
| --- | --- | --- | --- |
| `ratvic-website` | `apps/website` | `npm run build:website` | `apps/website/dist` |
| `ratvic-app` | `apps/customer-app` | `npm run build:app` | `apps/customer-app/dist` |
| `ratvic-console` | `apps/admin-console` | `npm run build:console` | `apps/admin-console/dist` |
| `ratvic-crm` | `apps/crm` | `npm run build:crm` | `apps/crm/dist` |

For each project:

1. Vercel → **Add New → Project** → import `raviranjankrmaurya/ratvic`.
2. **Root Directory**: leave as the repository root (`./`). The `vercel.json` inside each app
   supplies the build command and output directory, so the same repo produces four different
   sites without duplicated configuration.
3. Framework preset: **Vite** (already declared in `vercel.json`).
4. Add the environment variables below, then deploy.

> Setting Root Directory to `apps/<app>` instead also works, but then override the build
> command to `cd ../.. && npm run build:<app>` and the output directory to `dist`.

## Environment variables (Vercel)

Set these under **Project → Settings → Environment Variables**, for **Production** (and
**Preview** if you use preview deployments — the value is baked in at build time, so a preview
built without it calls `localhost`).

| Variable | Value | Which projects |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://ratvic-api.onrender.com` (or `https://api.ratvic.in`) | all four |
| `VITE_DATA_MODE` | `api` | app, console, crm |

There is **no** database URL, Redis password, R2 key, JWT secret or Resend key on Vercel. If you
ever feel the need to add one, the answer is a new endpoint on the API instead.

## Order of operations (matters)

1. Deploy the API on Render first, and wait for `/actuator/health/readiness` to return `UP`.
2. Deploy the four Vercel projects with `VITE_API_BASE_URL` pointing at the Render API.
3. Note the four Vercel domains, then set on the **Render API** and redeploy it:

   ```
   RATVIC_CORS_ORIGINS=https://ratvic-website.vercel.app,https://ratvic-app.vercel.app,https://ratvic-console.vercel.app,https://ratvic-crm.vercel.app
   ```

   Use your custom domains instead if you attached them. No trailing slash, no wildcards.
   Skipping this step produces a CORS error in the browser console and a rejected preflight in
   the API log.

## Custom domains

`ratvic.in` is the production domain (apex primary, `www` redirects). The exact DNS records for
GoDaddy are in `docs/DOMAINS.md`.

| Host | Points at |
| --- | --- |
| `ratvic.in`, `www.ratvic.in` | `ratvic-website` (Vercel) |
| `app.ratvic.in` | `ratvic-app` (Vercel) |
| `console.ratvic.in` | `ratvic-console` (Vercel) |
| `crm.ratvic.in` | `ratvic-crm` (Vercel) |
| `api.ratvic.in` | Render API service |
| `cdn.ratvic.in` | Cloudflare R2 bucket (media) |

Vercel issues certificates automatically. Add each custom domain in **Project → Settings →
Domains**, then update `RATVIC_CORS_ORIGINS` on Render to the custom origins.

## SPA routing

All four apps use client-side routing, so `vercel.json` rewrites every path to `index.html`.
Without it, a hard refresh on `/insights/some-article` returns 404. Hashed assets under
`/assets/*` are served with `max-age=31536000, immutable` because Vite fingerprints them.

## Verification

```bash
# 1. the site loads and routes
curl -sI https://ratvic-app.vercel.app/ | head -1              # 200
curl -sI https://ratvic-app.vercel.app/approvals | head -1      # 200 (rewrite, not 404)

# 2. the bundle points at the API, not localhost
curl -s https://ratvic-app.vercel.app/assets/index-*.js | grep -c "onrender.com"   # > 0

# 3. sign-in works end to end
#    open the app in a browser, sign in, watch the Network tab: requests go to the API host
```

In the browser, also check the console for CORS errors and confirm images load from
`cdn.ratvic.in` (or the presigned R2 URL).

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| App calls `http://localhost:8080` | `VITE_API_BASE_URL` was added after the last build | redeploy with the variable present (build-time inlining) |
| CORS error on every request | `RATVIC_CORS_ORIGINS` on Render is missing the Vercel origin | add the exact origin (no trailing slash) and redeploy the API |
| 404 on refresh of a nested route | `vercel.json` rewrite missing or Root Directory overridden | keep the repo-root Root Directory so the app's `vercel.json` applies |
| Preview deployment fails to sign in | variable set for Production only | add `VITE_API_BASE_URL` to the Preview environment too |
| API 502 for a minute | Render free instance cold start | warm the API before a demo, or use a paid instance |
