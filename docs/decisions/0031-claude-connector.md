---
status: Accepted
date: 2026-12-22
deciders: fasluolassery
requirements: [REQ-086, REQ-087, REQ-088, REQ-089, REQ-090, REQ-091, REQ-092]
issue: "#257"
---

# ADR-0031: Manage the CMS through a Claude connector (Phase 9)

## Context and problem

The website went live on Payload on 22 December 2026. The owner wants the people who run emiratehub.ae to change its content by talking to Claude, in claude.ai, Claude Desktop or Claude Code. The spec left this for afterwards ("an MCP server, planned afterwards"). Claude reaches a custom connector (a remote MCP server) from Anthropic's servers, so it must be on the public internet, and claude.ai expects connectors to sign in with OAuth. The Ainorax website already runs one built this way (ainorax-web ADR-0017, live since 4 December 2026).

## Options considered

1. **`@payloadcms/plugin-mcp` in this app, with our own OAuth sign-in.** People sign in with their CMS login. Purpose-built tools run with their CMS rights. No new server or cost. The sign-in code is ported from ainorax-web, where it has already been reviewed.
2. **The plugin with API keys only.** Least work, but claude.ai needs OAuth for most accounts, and keys are long-lived and get pasted around.
3. **A separate MCP server, or a hosted identity service** (Auth0, WorkOS). One more thing to run, pay for and secure, and a second login.

## Decision

Chosen: **option 1**. The owner approved the plan on 22 December 2026 and answered its questions:

| # | Question | Decision | Other options |
|---|---|---|---|
| Q105 | Who may connect Claude | **Everybody with a CMS account**, admins and editors. Each person uses their own login | The owner only; admins only |
| Q106 | Which content | **All the everyday content in one go:** services, the Home, About, Services and Blog pages, site text, testimonials, posts, categories, authors, legal pages, image alt text and search details, plus redirects for admins | Services and search details first, the rest later |
| Q107 | May Claude publish | **Yes.** Claude can save a draft, schedule, or publish straight away, whichever the person asks for. The publishing checks still apply | Drafts only, a person publishes |
| Q108 | Blog tools while the Blog page is hidden | **Yes, built now** | Later |
| Q109 | Which Claude plans people have | Unknown. Nothing depends on it; each person needs a plan that allows custom connectors | |

Technical calls made with the plan:

- **P15. One address and one sign-in.** The connector is `https://emiratehub.ae/api/mcp`. Sign-in uses OAuth 2.1 with PKCE (S256) and automatic client registration, and the consent page uses the normal CMS login. Redirects are accepted only to Claude's own callback and to loopback addresses (Claude Code).
- **P16. Rights follow the CMS.** Every tool runs as the signed-in person with access control on, so an editor can't do through Claude what the admin doesn't let them do. Each account has a **Claude access** switch, on by default. An admin can turn it off for one person, and it applies on their next request.
- **P17. Tokens.** Stored only as keyed hashes. Access lasts 1 hour, and refresh lasts 30 days and rotates on each use. A refresh token used twice disconnects that connection. A **Claude connections** list under Admin shows every connection: admins see all and editors their own. Ticking Revoked disconnects one, for good.
- **P18. Purpose-built tools only.** The plugin's generic create, update and delete tools stay off. Posts and legal pages take Markdown, turned into rich text on the server. Pages and site text take only the fields being changed, and Payload checks them as it does in the admin.
- **P19. Nothing is deleted for good through Claude.** Removing something means unpublishing it or moving it to the bin, and only where the person's role allows.
- **P20. Settings stay in the admin.** Brand, Search and tracking, Company details, Header and footer, accounts and lead statuses have no Claude tools. *Changed by Q110: admins can now change the four settings pages, except the tracking IDs and ownership codes.* Picture uploads also stay in the admin; Claude picks from the library and can fix alt text.
- **P21. Traceable.** Changes made through Claude appear in the action log as the person, marked "via Claude". The server log records every tool call (person, tool, item, result), never the content.
- **P22. Limits and an off switch.** `MCP_ENABLED=1` turns it on, so it's off unless set. nginx limits requests to `/api/oauth/` and `/api/mcp`, and the app limits each person to 60 actions a minute.
- **P23. Checked before switching on.** A security review of the sign-in, and a test of the whole flow from claude.ai against the live site, before the owner's go.

## Consequences

- Good: editors work from Claude with their own login, and removing someone's account or Claude access cuts them off.
- Good: no new server, service or cost.
- Cost: we own a small OAuth server. It has its own tests (PKCE, redirects, expiry, rotation, reuse, revoking) and a security review.
- Cost: changes made through Claude go live without a second person checking, by the owner's choice (Q107). The action log and versions show who changed what, and any page can be put back from its versions.
- Follow-up: an editor guide explaining how to add the connector in claude.ai and what to ask. *Dropped: the owner explains it to the client directly (#264).*

## More tools after launch (22 December 2026)

After the first connection from claude.ai, the owner asked for more (#276):

| # | Question | Decision | Other options |
|---|---|---|---|
| Q110 | May Claude change the settings pages | **Yes, for admins:** Brand, Company details, Header and footer, and Search and tracking. **Not** the tracking IDs (Google Tag Manager, Google Analytics, Meta Pixel) or the Google and Bing ownership codes, which stay in the admin. Settings have no drafts, so a change goes live at once, as in the admin | Every field, IDs included; none |
| Q111 | What the search and writing check does | **Warns only.** Claude runs it before publishing and says what to fix; publishing stays the person's call, as in the admin | Refuse to publish until hard rules pass |
| Q112 | Where connector problems show | **A box on the admin dashboard**, for admins, covering the last 7 days, like the failed-schedules box. There is no email service (owner) | Also count them in `/api/health` |
| Q113 | Version history through Claude | **Yes:** list an item's or page's versions and put an earlier one back as a draft, as Restore does in the admin | No |
| Q114 | Preview link | **Yes:** the same address as the admin's Preview button. It opens for anyone signed in to the CMS in that browser | No |

Not chosen this round: refusing a save when the item changed since Claude read it.
