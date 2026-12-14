---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-002, REQ-003, REQ-004, REQ-006, REQ-008, REQ-009, REQ-011, REQ-042]
issue: "#46"
---

# ADR-0024: Choose how content is stored, published and protected

## Context and problem

The spec lists what editors can write. It leaves open who may do what with each kind of content, how drafts and earlier versions behave, and what protects content the CRM depends on.

## Options considered and decision

The owner chose the first option in each row when approving the Phase 2 plan.

| # | Question | Chosen | Also considered |
|---|---|---|---|
| Q1 | Who can take a service off the website? | Admins only, the same as deleting it. The CRM refuses enquiries for a service it can't see | Editors too |
| Q2 | Who edits company details (phone, email, address, hours) and the header and footer? | Admins only. They appear on every page, and a wrong phone number loses enquiries | Editors too |
| Q3 | Offers that aren't services, such as the home banner's "UAE business license" | A third service type, "Offer": it has no page of its own, but the CRM accepts it. The banner and every price card must pick a service or an offer | A typed code on each card, as today |
| Q4 | Saving | Two buttons, "Save draft" and "Publish". No automatic saving, which would fill the action log | Save drafts automatically |
| Q5 | Restoring an earlier version | It comes back as a draft, to check and then publish. A service keeps its current web name. Lead statuses and admin settings have no drafts, so those change at once | It goes live straight away |
| Q6 | How many earlier versions are kept | The last 50 of each item | The last 20, or all |
| Q7 | Lead statuses the CRM depends on | Nobody can delete a status or change its web name. An admin can switch one off, except the default. Payload can't see which statuses have enquiries, so it protects them all | Admins can delete any except the default |
| Q8 | Writing blog posts | One writing box with headings, lists, links, quotes and pictures. Reading time is worked out automatically. The key points and highlighted quote stay, because the design shows them | Fixed heading and paragraph boxes, as today |
| Q9 | Blog categories | Their own short list, so a rename updates every post | Typed on the Blog settings page, as the spec first said |
| Q10 | Deleting something still in use | A picture, service, post or category can't be binned while something uses it. The message says where it's used | Allow it, and the page shows a gap |
| Q11 | Legal pages | Editors edit them. Only admins add or delete one | Editors do everything |
| Q12 | Search details on each page | Title, description, sharing title, sharing text, sharing picture and "hide from search engines". Keywords are left out, because Google ignores them | Keep keywords |
| Q13 | Brand colours | Ten named colours (brand red, headings, text, quiet text, text on dark, white, dark background, warm background, cool background, lines). The owner approves which old shades merge into which in Phase 3 | More or fewer |
| Q14 | Binned pictures (#44) | Accept that a copy can stay visible for up to 4 hours. Q10 already stops pictures in use being binned | Check every picture on every view, which slows pages |
| Q15 | Search engines and pictures (#44) | Open only the picture address in `robots.txt`. Done in Phase 4 | Keep it closed |

Publishing at a set time isn't included, because it needs a background job on the server.

## Technical choices

- Each website page is one settings page (a Payload global). Its sections are fixed groups, each with a "Show this section" switch.
- A published page can't be unpublished, because the website would have nothing to show. Its sections can be switched off.
- Restoring uses our own address instead of Payload's. Payload's "restore as draft" replaces what visitors see on a settings page, and skips the checks.
- Payload lets anyone read binned items by asking for them, so every list hides its bin from visitors.
- Something restored from the bin comes back as a draft, unless it's published in the same step and passes every check.
- The text of a post or legal page can be published only if its pictures aren't in the bin and the pages it links to are published.
- MongoDB can refuse commands that arrive before a transaction's first one, so each transaction starts with one small read (`database.ts`).
- Web names are 60 characters at most: lowercase letters, numbers and single hyphens.

## Consequences

- Good: one wrong click can't take a service away from the CRM or leave a gap on a page
- Cost: editors need an admin to take a service down
- Follow-up: the website and the CRM list start using this content in Phases 4 and 5

## Revisit when

A third role is needed, or the CRM can tell Payload which statuses are in use.
