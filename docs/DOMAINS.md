# Domain setup — ratvic.in (GoDaddy DNS)

Primary host is the **apex** `ratvic.in`. `www.ratvic.in` 301-redirects to it, so there is one
canonical URL per page and no duplicate-content split.

## Host map

| Host | Serves | Platform |
| --- | --- | --- |
| `ratvic.in` | corporate website | Vercel (`ratvic-website`) |
| `www.ratvic.in` | 301 → `ratvic.in` | Vercel (same project) |
| `app.ratvic.in` | customer workspace | Vercel (`ratvic-app`) |
| `console.ratvic.in` | admin console | Vercel (`ratvic-console`) |
| `crm.ratvic.in` | CRM | Vercel (`ratvic-crm`) |
| `api.ratvic.in` | Spring Boot API | Render (`ratvic-api`) |
| `cdn.ratvic.in` | media variants | Cloudflare R2 custom domain (optional — see below) |

## Step 1 — Add the domains in the platforms first

Add each domain in its platform **before** touching DNS: the platform then shows the exact
record values for your account, which is more reliable than copying an IP from any guide.

1. **Vercel → `ratvic-website` → Settings → Domains** → add `ratvic.in` **and**
   `www.ratvic.in`. Set `ratvic.in` as the primary; Vercel then redirects `www` to it.
2. **Vercel → each of the other three projects → Settings → Domains** → add `app.`, `console.`,
   `crm.ratvic.in`.
3. **Render → `ratvic-api` → Settings → Custom Domains** → add `api.ratvic.in`. Render shows a
   CNAME target for it.
4. **Cloudflare → R2 → your bucket → Settings → Custom Domains** → add `cdn.ratvic.in`.

## Step 2 — GoDaddy DNS records

GoDaddy → **My Products → ratvic.in → DNS** (or *Manage DNS*). Delete GoDaddy's default
"Parked" A record and the default `www` CNAME first, then add:

| Type | Name | Value | TTL |
| --- | --- | --- | --- |
| `A` | `@` | **the A value Vercel shows** for the apex domain | 600 s |
| `CNAME` | `www` | `cname.vercel-dns.com` | 600 s |
| `CNAME` | `app` | `cname.vercel-dns.com` | 600 s |
| `CNAME` | `console` | `cname.vercel-dns.com` | 600 s |
| `CNAME` | `crm` | `cname.vercel-dns.com` | 600 s |
| `CNAME` | `api` | **the target Render shows** for `api.ratvic.in` | 600 s |
| `CNAME` | `cdn` | **the target Cloudflare shows** for the R2 custom domain | 600 s |

Notes:

- GoDaddy does not support `ALIAS`/`ANAME`, so the apex needs an `A` record (that is why Vercel
  gives you an A value for the root). If GoDaddy shows a conflict, remove its parked A record.
- Keep TTL low (600 s) until everything verifies, then raise it to 3600 s.
- Do not create a `CNAME` on `@` — it is invalid at the apex.

## Step 3 — Email on ratvic.in

The site links to `hello@`, `newbusiness@`, `privacy@` and `legal@ratvic.in`. Create those
mailboxes at your mail provider (Google Workspace, Zoho Mail, Microsoft 365 — Zoho has a free
tier that covers a small team), then add the provider's records in the same GoDaddy DNS zone:

| Type | Name | Purpose |
| --- | --- | --- |
| `MX` | `@` | routes inbound mail (provider gives priority + host) |
| `TXT` | `@` | `v=spf1 include:<provider> ~all` — authorises outbound senders |
| `TXT` | provider's DKIM selector | DKIM signing key (provider gives the full value) |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@ratvic.in` — start at `p=none`, tighten later |

Transactional email (password resets, campaign delivery) is sent by **Resend** from the API, not
from these mailboxes. Verify `ratvic.in` in the Resend dashboard and add the DKIM/SPF records
Resend gives you; without that, delivery lands in spam or is rejected.

The website contact form does **not** depend on any mailbox: enquiries are written to the API
database and appear in the console under *Support*.

## Step 4 — Update the API's CORS list

After the custom domains resolve, set on Render and redeploy the API:

```
RATVIC_CORS_ORIGINS=https://ratvic.in,https://app.ratvic.in,https://console.ratvic.in,https://crm.ratvic.in
```

Then rebuild the four Vercel projects with `VITE_API_BASE_URL=https://api.ratvic.in` — the value
is inlined at build time, so a DNS change alone does not update the bundle.

## Step 5 — Verify

```bash
# DNS
dig +short ratvic.in A
dig +short www.ratvic.in CNAME
dig +short api.ratvic.in CNAME
dig +short app.ratvic.in CNAME

# TLS + redirect (www must 301 to the apex)
curl -sI https://ratvic.in | head -3
curl -sI https://www.ratvic.in | grep -i "^location"      # -> https://ratvic.in/

# API
curl -s https://api.ratvic.in/actuator/health/readiness   # {"status":"UP"}

# the bundle must call the API host, not localhost
curl -s https://app.ratvic.in/assets/index-*.js | grep -c "api.ratvic.in"

# mail
dig +short ratvic.in MX
dig +short ratvic.in TXT
```

Browser checks: sign in on `app.ratvic.in` (Network tab → requests to `api.ratvic.in`, no CORS
errors), upload an image in the console and confirm it loads from `cdn.ratvic.in`.

## If media is not on Cloudflare R2

A custom domain in front of the bucket needs the zone to be active on Cloudflare. When media lives
on another S3-compatible store (Supabase Storage, Backblaze B2) or the domain stays on GoDaddy DNS,
skip the `cdn` record entirely: leave `R2_PUBLIC_BASE_URL` empty and the API returns presigned URLs
that point straight at the provider. Nothing else changes.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ratvic.in` shows a GoDaddy parking page | default parked A record still present | delete it; keep only the Vercel A record |
| Vercel says "Invalid Configuration" for the apex | A record missing or pointing elsewhere | copy the exact A value Vercel shows |
| `www` loads the site but does not redirect | apex not set as primary in Vercel | reorder domains in Vercel → Domains |
| Certificate error on a subdomain | DNS record not propagated yet | wait for TTL, then re-check with `dig` |
| API returns CORS error from the new domain | `RATVIC_CORS_ORIGINS` still lists the old host | update and redeploy the API |
| App still calls `localhost:8080` | bundle built before `VITE_API_BASE_URL` was set | redeploy the Vercel project |
| Mail to `hello@ratvic.in` bounces | MX records not added | add the provider's MX/SPF/DKIM records |
