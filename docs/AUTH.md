# Authentication

Two sign-in paths coexist. Both end at the same place: an `AppUserPrincipal` carrying the user,
the organisation and the role, resolved from PostgreSQL.

| Path | Who issues the token | Where it is verified |
| --- | --- | --- |
| Password | this API (`JwtService`, HS256) | `JwtAuthenticationFilter` |
| Clerk (Google / Microsoft SSO) | Clerk | same filter, JWKS verification, RS256 |

Clerk supplies **identity only**. Organisation, membership and role stay in this database, so
tenant isolation (`TenantContext` + row-level security) and the approval rules are unchanged.

## Enabling Clerk

1. **Create the application** in the Clerk dashboard and pick the sign-in strategies you want
   (Google, Microsoft, email code). Copy the **Publishable key** and **Secret key**.
2. **Session token claims.** Clerk session tokens carry `sub` but not `email` by default. Do one
   of these so an unknown identity can be matched to an existing account:
   - *Sessions → Customize session token* and add `{ "email": "{{user.primary_email_address}}" }`
     (preferred — one fewer network call), or
   - leave it out and set `CLERK_SECRET_KEY`; the API then asks Clerk's Backend API for the
     primary email once and caches it for five minutes.
3. **Backend environment (Render):**

   | Variable | Value |
   | --- | --- |
   | `CLERK_ENABLED` | `true` |
   | `CLERK_ISSUER` | `https://<your-app>.clerk.accounts.dev` (or your Clerk custom domain) |
   | `CLERK_SECRET_KEY` | `sk_…` — only if the token has no email claim |
   | `CLERK_AUDIENCE` | optional, only if you set a custom audience |
   | `CLERK_JWKS_URI` | optional override for the JWKS endpoint |

4. **Front ends (Vercel):** `VITE_CLERK_PUBLISHABLE_KEY=pk_…` on each of the three product apps.
   The publishable key is public by design; the secret key must never reach a browser. Without
   the key the apps render the password form only — nothing breaks.

## How an identity is matched

Resolution order, first match wins:

1. `user_accounts.external_subject` equals the token's `sub` → sign in.
2. An account with the same email exists and `CLERK_AUTO_LINK_BY_EMAIL` is on → link it by
   writing the subject onto that row, then sign in.
3. Email obtained from Clerk's Backend API → step 2 again.
4. Otherwise **403** with "not linked to a RATVIC account. Ask an administrator to invite …".

An account is never created implicitly: a user with no workspace would otherwise be
authenticated against an empty organisation.

An `INVITED` or `DISABLED` membership is refused with "no active workspace" — inviting someone
in the console and then activating the membership is what grants access.

## What is deliberately not done

- **No automatic user provisioning.** Provisioning belongs to the invite flow, not to a login.
- **No Clerk Organisations.** Memberships and roles already live here; duplicating them would
  create two sources of truth for tenant isolation.
- **No password migration.** Existing password hashes stay valid, so nobody is locked out on
  the day Clerk is switched on. Users who sign in through Clerk simply gain a linked subject.
- **No token exchange endpoint.** The API accepts the Clerk session token directly as a Bearer
  token, which keeps the front end from holding two kinds of credential.

## Verifying it works

```bash
# is the second path enabled?
curl -s https://api.ratvic.in/api/v1/auth/methods
# {"password":true,"clerk":{"enabled":true}}

# a Clerk session token should be accepted, an unsigned one must not be
curl -s https://api.ratvic.in/api/v1/auth/me -H "Authorization: Bearer <clerk-session-token>"
curl -s -o /dev/null -w '%{http_code}\n' https://api.ratvic.in/api/v1/auth/me \
  -H "Authorization: Bearer not-a-real-token"     # 401
```

In the browser: open a product app → **Continue with Google or Microsoft** → complete the flow →
the app lands on the overview screen. If the identity has no account, the login page shows the
exact 403 message instead of looping.
