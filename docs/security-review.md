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

# Claude connector review (Phase 9)

REQ-092, issue #263, ADR-0031 P23. Done on 22 December 2026 against the code on `main` after Tasks 1 to 5 (#266 to #270), and a release-style build with `MCP_ENABLED=1`. The connector stays off on the live site until the owner picks below and says go.

## Checked and fine

- **Off means gone:** without `MCP_ENABLED=1`, `/api/mcp`, `/api/oauth/*` and the `.well-known` addresses answer 404 (`cms/mcp-off.spec.ts`).
- **Sign-in:**
  - only the PKCE S256 flow; codes work once and last 60 seconds
  - redirects go only to Claude's callback or a loopback address
  - approval uses the normal CMS login, and Payload only accepts that login from the site itself or a top-level browser visit, so another site can't approve in someone's name
  - the approval form is tied to the person and the exact request
  - the consent page can't be framed (`frame-ancestors 'self'`)
- **Tokens:**
  - stored only as keyed hashes
  - access tokens last 1 hour; refresh tokens last 30 days and change on every use
  - a reused refresh token ends the whole connection
  - revoking, switching off Claude access, or losing the CMS role stops the next request
- **Who can do what:**
  - every tool runs as the person with the CMS's normal rules (`overrideAccess: false`), so it can't do anything the person couldn't do in the admin
  - settings, accounts, lead statuses, enquiries and picture uploads have no tools
  - there's no tool that deletes for good, and `deletedAt` is dropped from changes
- **Order of checks:** the token is checked before the request body is read, so only a working connection reaches the tool code.
- **Traces:** changes appear in the action log as "… via Claude". The server log records person, tool, item and result, never the content.
- **App limits** per address: registration 10 an hour, approval 30 a minute, tokens 60 a minute; at most 1,000 registered clients. Tool calls: 60 a minute per person.

## Findings

| # | Finding | Risk | Proposed fix | Owner pick |
|---|---|---|---|---|
| S6 | The plugin's helper library (`mcp-handler`) pinned an old MCP SDK (1.26.0) with 6 published advisories. Two matter here: one large request could use up memory, and request size wasn't limited. | High on paper; only reachable with a working connection | Use the fixed SDK 1.32.0 for it (`overrides` in `package.json`). All tests and the HTTP check pass with it. | Fixed in this PR |
| S7 | `zod` 3 can use up memory checking a very large list (GHSA-mrhx-c7xc-m3w5). There's no fix for version 3, and the plugin needs version 3. `@hono/node-server` has a moderate advisory in a file-serving feature that isn't used. | Low: only reachable with a working connection | nginx limit of 1 MB per request on `/api/mcp` and `/api/oauth/`, and accept the rest until the plugin moves to zod 4 | Fix the 1 MB cap; accept the rest (owner, 22 December 2026) |
| S8 | The app's limits are kept in memory, so they reset when a release goes live. nginx has no limit on the connector's addresses yet. | Low | nginx limits like the sign-in one (S3): `/api/oauth/` 30 a minute per address, `/api/mcp` 120 a minute | Fix (owner, 22 December 2026) |
| S9 | Loopback redirects (`http://127.0.0.1:…`) are allowed so Claude Code can connect. | Low: PKCE and the person's own approval are still needed | Keep. Or allow only Claude's own callback (claude.ai, desktop and mobile apps) | Keep (owner, 22 December 2026) |
| S10 | A connection can do everything the person can, including publishing (Q107). A stolen refresh token would work for up to 30 days. | Medium, by choice | Accept: hashed storage, rotation with reuse detection, the Claude connections list for revoking, the per-person switch and the action log | Accepted risk (owner, 22 December 2026) |
| S11 | Claude reads website content. Text written into a post could try to give Claude instructions. | Low: only staff write content, and enquiries and the CRM can't be reached | Accept | Accepted risk (owner, 22 December 2026) |
| S12 | Found while building REQ-097: broken JSON from a working connection made `mcp-handler` hang the request and throw an unhandled error, which can stop the server process. | Medium: needs a working connection | Check the body after the token and before the library, and answer 400 Parse error (JSON-RPC -32700) | Fixed in #282 (bug fix, no choice involved) |
