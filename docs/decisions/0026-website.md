---
status: Accepted
date: 2026-12-15
deciders: fasluolassery
requirements: [REQ-007, REQ-010, REQ-012, REQ-014, REQ-015, REQ-023, REQ-030, REQ-031, REQ-032, REQ-053, REQ-064]
issue: "#80"
---

# ADR-0026: Choose how the website reads, previews and tracks

## Context and problem

In Phase 4 every public page moves from Sanity to Payload, keeping today's design. Building it raised the questions below.

## Options considered and decision

The owner approved the Phase 4 plan on 15 December 2026, choosing the first option in each row. For W2 the owner chose both kinds of preview.

| # | Question | Chosen | Also considered |
|---|---|---|---|
| W1 | How pages get fresh content | Content is kept in a cache that is cleared the moment something is published. Pages are put together on each visit from that cache (replaced by ready-made pages in ADR-0029 Q12). The build needs no database | Next.js "Cache Components" |
| W2 | How editors preview a draft | Both: a Preview button that opens the real page with the draft in a new tab, and a panel beside the form that refreshes on every "Save draft" | Button only; panel only |
| W3 | What the consent banner asks | One question for all tracking: "Accept" and "Reject", the same size, and "Cookie settings" in the footer | Separate switches for measuring and advertising |
| W4 | How long the answer is kept | 6 months | 12 months |
| W5 | Legal page addresses | `/privacy-policy` and `/terms-and-conditions`. A footer link shows only once its page is published | Under `/legal/…` |
| W6 | `/coming-soon` | Redirect to the home page, permanently | Keep the page |
| W7 | The 6 additional service pages missing from the sitemap | Add them | Leave them out |
| W8 | Titles that repeat the brand | The title is written once, and " \| Emirate Hub" is added once | Editors type the whole title |
| W9 | Checking the look, speed and accessibility | Playwright screenshots of old and new side by side; axe on every pull request; Lighthouse on the phone setting by hand, and again on the server in Phase 6 | By hand in Chrome |
| W10 | Animations | Keep them, and take the framer-motion update (#14). TypeScript 7 (#13) and ESLint 10 (#34) stay parked | Keep framer-motion 13 |
| W11 | The Phase 2 leftovers in #62 | Fix all four | Accept some |
| W12 | Brand red on the dark background (4.41:1) | Checked at 3:1 there, the rule for large text, because red only colours headings on dark. Small red text on dark gets the 4.5:1 warning | Change the shade |
| W13 | How the work runs | One run with a time estimate | Stop after each piece |
| W14 | Text too faint for WCAG AA (#104), chosen 16 December 2026 | Small text gets its own shade, worked out from the brand red so it reaches 4.5:1: darker on light backgrounds, lighter on dark ones, and darker again in the see-through header. Faded white text on the red price card becomes full white. Large headings, buttons and backgrounds keep the brand red. The accessibility check covers colour contrast again | Darken the brand red everywhere; keep the colours |
| W15 | The Google map on the About page (#107), chosen 16 December 2026 | It loads after a click on "Show map", or straight away once tracking is accepted. Until then nothing loads from Google, and the address and the "Open in Google Maps" button stay beside it. **Replaced 21 December 2026 by ADR-0029 Q94:** the map loads straight away | Load only after Accept; keep loading it at once |

## Technical choices

- One module reads all content through Payload's local API. Each read is cached with tags. Payload hooks clear the tags of whatever was saved, with an immediate expiry, so the next visit renders fresh.
- If the database can't be reached, the cached copy keeps being served. A page that was never cached gets a short "try again" page with status 503 and no company details.
- No page content is kept in code, not even as a fallback (REQ-015). Changed by ADR-0029: a saved copy is kept as data, outside the code.

## Consequences

- Good: publishing shows at once, and the site rides out a database outage
- Cost: just after a release the cache is empty, so an outage at that moment shows the "try again" page
- Follow-up: speed is measured again on the server in Phase 6
