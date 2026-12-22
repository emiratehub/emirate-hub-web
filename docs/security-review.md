# Security review before launch

REQ-056, issue #227. Done on 22 December 2026 against staging (`v2026.12.22-6`), the code on `main`, and the server's web settings. Focus: what becomes public when emiratehub.ae points at the new site, mainly the CMS sign-in and the CMS's data API. The owner picks the fixes; each pick is recorded below. S1 to S4 are done in the nginx settings when emiratehub.ae is switched to the new site, which is on the server and not in this repo.

## Checked and fine

- **Sign-in:** 5 wrong passwords lock an account for 15 minutes (ADR-0023 P2). Sign-ins last 7 days. Cookies are `Secure` and `SameSite=Lax` on https. "Forgot password" says to ask an admin (Q103), so no reset email can be abused.
- **Requests from other sites:** the CMS only accepts signed-in requests from the site's own address (`cors` and `csrf` are `SITE_URL`).
- **First account page:** the CMS already has an admin, so `/admin/create-first-user` no longer makes accounts.
- **Data API, as an anonymous visitor:**
  - Refused: accounts, action log, import records, lead statuses, picture list, redirects, Search and tracking, all versions, jobs and preferences.
  - Readable: only published services, posts, testimonials, legal pages, categories and authors, plus the page settings and company details the website shows anyway.
  - Asking for `?draft=true` still returns the published version (`cms/roles.spec.ts` › REQ-003).
- **GraphQL** is switched off.
- **Security headers** on every page (`security-headers.spec.ts` › REQ-056): HSTS, no framing by other sites, no content-type sniffing, strict referrer, camera, microphone and location off.
- **Server:** the new site's ports (3010, 3011) and the tunnel (3009) listen inside the server only. The AWS firewall allows only 22, 80 and 443. The certificate covers emiratehub.ae and www, renews itself, and is valid to 27 February 2027.
- **Dependencies:** `npm audit --omit=dev` finds 0 known problems.

## Findings

| # | Finding | Risk | Proposed fix | Owner pick |
|---|---|---|---|---|
| S1 | The emiratehub.ae nginx block has no upload size, so nginx's default of 1 MB applies. Pictures over 1 MB (up to 10 MB is allowed) would fail to upload. | Editors blocked | Add `client_max_body_size 12m` when switching the domain | Fix (owner, 22 December 2026) |
| S2 | `https://www.emiratehub.ae` serves the site itself instead of sending visitors to emiratehub.ae. The CMS only trusts `SITE_URL`, so signing in through www fails, and search engines see two copies of every page. | Broken sign-in on www, split search ranking | Send www to `https://emiratehub.ae` with a permanent redirect, when switching the domain | Fix (owner, 22 December 2026) |
| S3 | No limit on sign-in attempts per visitor. The account lock stops password guessing, but anyone who knows an editor's email can keep that account locked by trying 5 wrong passwords every 15 minutes. | Editors locked out | nginx limit on `/api/users/login`, for example 10 a minute per address | Fix (owner, 22 December 2026) |
| S4 | nginx shows its exact version in the `Server` header. | Low: helps attackers pick known bugs | `server_tokens off` in `nginx.conf`. It also covers the CRM sites. | Fix (owner, 22 December 2026) |
| S5 | `/api/health` is public and shows the version, the age of the saved copy and the error count. | Low | Accept: the uptime alert needs it, and it holds nothing secret | Accepted risk (owner, 22 December 2026) |

## Still open from the spec

- No backups (owner, Q99). If the Atlas database is lost, the content comes back only from the saved copy on the server.
- The form has no spam check yet (owner, 22 December 2026).
