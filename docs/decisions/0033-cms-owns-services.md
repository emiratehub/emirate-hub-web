---
status: Accepted
date: 2026-12-23
deciders: fasluolassery
requirements: [REQ-040, REQ-098]
issue: "#299"
---

# ADR-0033: The CMS owns services; the CRM keeps a copy it is sent (updates ADR-0032)

## Context and problem

ADR-0032 gave the CRM its own services list, and on 23 December 2026 CRM admins could also add, rename and delete services there. The CMS has its own list too, with the pages, pictures and search details. Two lists that can both be edited drift apart: a service renamed in one place keeps its old name in the other. That breaks the one-source-of-truth rule.

## Options considered

1. **The CMS owns services and sends them to the CRM.** The CRM keeps a read-only copy, so it never asks the CMS for anything and keeps working when the website is down.
2. **Keep two editable lists.** No work, but they drift.
3. **The CRM owns services and the website reads them.** One source, but the website then depends on the CRM, and the CRM is the wrong owner of page content.

## Decision

Chosen: **option 1** (owner, 23 December 2026). This is the usual "system of record" pattern: one owner per kind of data, other systems keep a copy that the owner pushes, a full send now and then catches any missed push, and the systems are linked by a key that never changes (the web name).

- After every final change to a service (publish, unpublish, edit, bin, delete), the CMS sends its whole published list of services and offers, in order, to the CRM (`PUT /api/v1/website/services`, with the website key). It also sends it at start-up and once a day.
- The CRM makes its copy exactly that list: it adds new ones, updates changed ones (and the service name on their enquiries), and turns off ones no longer published. It never deletes, so old enquiries keep their service. Sending the same list again changes nothing.
- In the CRM dashboard, Services is read-only with a link to the CMS. Lead statuses stay CRM business (ADR-0032), edited in the CRM.
- The fallback from ADR-0032 stays: an enquiry from this website about a service the CRM hasn't been sent yet still adds it. The next send corrects it.

## Consequences

- One place to change services. The CRM still works when the website or CMS is down, with the last list it was sent.
- A failed send is logged as an error; the next change, start-up or daily send puts it right.
- Supersedes the last consequence of ADR-0032 (a renamed service kept its old title in the CRM).
