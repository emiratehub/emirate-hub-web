---
status: Accepted
date: 2026-12-15
deciders: fasluolassery
requirements: [REQ-020, REQ-021, REQ-022, REQ-024]
issue: "#65"
---

# ADR-0025: Choose how today's content moves into Payload

## Context and problem

The spec says a script moves the content from a saved copy of Sanity, and the owner approves which colours merge, which pictures are left out and which fields are dropped. Reading the content raised more questions, listed below.

## Options considered and decision

The owner chose the first option in each row when approving the Phase 3 plan.

| # | Question | Chosen | Also considered |
|---|---|---|---|
| R1 | Which email visitors see (`info@` in the footer, `contact@` in the search details) | `info@` | `contact@` |
| R2 | The home FAQ asks two questions twice | Merge each pair into one answer: first text, then second | Keep only the first answer |
| R3 | The 3 price cards have no service, so the CRM refuses their enquiries today | Three offers of their own. The top banner uses its own offer, `uae-business-license` | Point them at existing services |
| R4 | 21 old shades and 10 brand colours | Each shade goes to the nearest brand colour (table below). These are approved differences for the Phase 4 look check | More brand colours |
| R5 | 17 of the 45 Sanity pictures are used nowhere | Leave them out of Payload. They stay in the saved copy and the final archive | Import them all |
| R6 | The home page shows 4 blog cards for articles that don't exist | Import them as draft posts. The home Blog section is off until one is published | Drop them |
| R7 | Many pictures have no description | Claude writes one for each used picture; the owner can change any | The owner writes them |
| R8 | Sanity marks some services "main" and some "normal", but the website treats them the same | All 7 become main services | Keep a difference |
| R9 | Can an admin unpublish a service a published page uses? | No, the same "still used in" message as the bin | Allow it |
| R10 | Can an editor bring back a service an admin binned? | Yes, as a draft | Admins only |
| R11 | 7 alerts in the code-checking tool | Clear them now | Leave them |
| R12 | How the work runs | One run with a time estimate | Stop after each piece |

### R4: colour merges

| Old shades | Brand colour |
|---|---|
| `#111827`, `#1F2937` | Headings |
| `#4B5563`, `#374151` | Text |
| `#6B7280`, `#9CA3AF` | Quiet text |
| `#D1D5DB` | Text on dark backgrounds |
| `#E02126`, `#FF0008`, `#C62F34` | Brand red |
| `#FFFFFF` | White |
| `#000000`, `#0D1015`, `#0A0D14`, `#141414` | Dark background |
| `#FAF9F6`, `#F2F3EE`, `#F7F8F4` | Warm light background |
| `#F8F6FB`, `#FAFAFC` | Cool light background |
| `#E2E8F0` | Lines and borders |

## Technical choices

- The saved copy is made from Sanity's public address, so it holds exactly what the website shows: published items only. It isn't committed, because the repo is public.
- The import writes through Payload's own API with every check on, never straight into the database.
- A hidden list records which Sanity item became which Payload item. That is how a second run updates instead of duplicating, and how it leaves items made by hand alone.

## Consequences

- Good: the import can be rehearsed as often as needed, and the last run on launch day is the same script
- Cost: anything only in Sanity drafts isn't copied. Publish it in Sanity before the last run
- Follow-up: the website reads this content in Phase 4, and the CRM in Phase 5

## Revisit when

Content is edited in both systems at once, which the launch plan avoids by freezing Sanity first.
