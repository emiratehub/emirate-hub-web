---
status: Accepted
date: 2026-12-21
deciders: fasluolassery
requirements: [REQ-056, REQ-060, REQ-061, REQ-062, REQ-063, REQ-065, REQ-069]
issue: "#220 to #229"
---

# ADR-0030: Choose how releases are built, shipped and watched (Phase 6)

## Context and problem

The website and CMS are ready (Phase 4B and the audit). The live server is a 1.9 GB machine that already runs the old website and the CRM, and the owner can't upgrade it. A clean build needs about 2.3 GB, and the running site about 470 MB (measured 21 December 2026). Releases need the owner's approval (ADR-0016), no downtime, and an automatic way back (REQ-061).

## Decision

The owner approved the Phase 6 plan on 21 December 2026: all recommendations, except Q98 and Q99.

| # | Question | Decision | Other options |
|---|---|---|---|
| Q96 | The build reads content (ADR-0029 Q40), but the database must stay private | GitHub fetches the live site's saved copy of published content from the server and builds with `CONTENT_SOURCE=copy`. It's public data anyway. The build refuses a copy that is missing a part, has no home page or services, or that the site marked as failed. Its age isn't checked, because the copy is only rewritten on publish | Build with no content and make pages on first visit; open Atlas to GitHub |
| Q97 | Where releases are rehearsed before launch | **Changed 21 December 2026 (#236): through an SSH tunnel**, at `http://localhost:3009`. nginx listens on 127.0.0.1:3009 inside the server only and forwards to the live release. No DNS record, certificate or preview password. Was: `new.emiratehub.ae` behind a password | `new.emiratehub.ae` behind a password (first pick); no rehearsal before launch |
| Q98 | Where pictures live | **A private S3 bucket**, served through the website, with access from the server's EC2 role (no keys stored). Local development keeps the disk | The server's disk (recommended) |
| Q99 | Backups | **None for now.** REQ-062 moves out of Phase 6 as an accepted risk, until the owner brings it back | A private S3 bucket (recommended); Atlas's own backups |
| Q100 | Who watches the site | UptimeRobot (free) checks `/api/health` every 5 minutes and emails the owner, with a certificate-expiry alert. From launch: a site seen only through a tunnel can't be watched from outside (#236) | A scheduled GitHub check |
| Q101 | `mongodb+srv://` addresses (refused by ADR-0023) | Allowed: Payload 3.97's driver fixed the hole (#161) | Keep refusing and use Atlas's standard address |
| Q102 | Release numbers | The date and a count, `v2026.12.22-1`. The change list is the merged PR titles since the last release | Semantic versions |
| Q103 | Forgotten passwords (ADR-0023 P5) | Stays "ask an admin": no email service | An email service |
| Q104 | Room to run old and new together during a switch | A 2 GB swap file on the server | Stop the old one first, with a few seconds of downtime |

Technical calls approved with the plan:

- **P7.** The new site runs as `ubuntu` under pm2 (`ehw-blue` or `ehw-green`) on 127.0.0.1, port 3010 or 3011.
- **P8.** Node 24 for the new site only, in `~/.local/node-24/`. The live apps keep Node 20.
- **P9.** GitHub deploys with its own SSH key, allowed to run only the deploy script.
- **P10.** The server keeps the last 3 releases. Rollback starts the previous one and switches nginx back.
- **P11.** `/api/health` answers 200 or 503 with what is up and the version, and no secrets.
- **P12.** Server changes are made only by scripts in the repo (`scripts/server/`), safe to run twice, which only check unless given `--yes`.
- **P13 (#220).** The release is Next.js's `standalone` server plus static and public files and `release.json`, about 20 MB. The packing step leaves out settings, the saved copy, pictures, test files and import data, which Next's file tracing would otherwise copy in.
- **P14 (#225).** Pictures are named in the bucket exactly as on the disk, with no folder: the bucket holds nothing else, and pictures saved before the move have no folder recorded. Payload's S3 plugin is always on the Images list, switched off without `S3_BUCKET`, so the list has the same fields everywhere. If S3 doesn't answer, `/pictures/<file>` answers 503 and is never kept, and `/api/health` reports pictures as down.

## What this changes from earlier decisions

- **ADR-0015.** Pictures are in S3, as first planned. Phase 4B kept them on the disk for development.
- **ADR-0016.** Unchanged in purpose. This ADR adds how: a `production` environment in GitHub with the owner as the required reviewer.
- **ADR-0023.** `mongodb+srv://` addresses are allowed (Q101). Forgotten passwords stay as they are (Q103).
- **REQ-062.** Moved out of Phase 6 (Q99).

## Consequences

- Good: the server never builds, so the release fits on 1.9 GB, and a failed release never replaces a working one
- Good: the database stays private; the build sees only public content
- Cost: the owner's console steps (firewall, Atlas user, DNS, S3 bucket and role, GitHub reviewer)
- Accepted risk: no backups of the website database or pictures until the owner brings REQ-062 back
- Accepted risk: one server for the website, CRM and API, as before
