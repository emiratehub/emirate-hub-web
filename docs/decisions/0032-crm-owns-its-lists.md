---
status: Accepted
date: 2026-12-23
deciders: fasluolassery
requirements: [REQ-040, REQ-041, REQ-043]
issue: "#293"
---

# ADR-0032: The CRM owns its own lists (Plan v2, supersedes ADR-0019)

> Services part updated by [ADR-0033](0033-cms-owns-services.md) (23 December 2026): the CMS owns services and sends them to the CRM. Statuses stay as decided here.

## Context and problem

The spec (ADR-0019, REQ-040, REQ-041) had the CRM backend fetch its services and lead statuses from this website's CMS and keep a saved copy for when the CMS is down. Until that was built, the CRM kept reading them from Sanity. After launch the website's form offers services that are not in Sanity's list (three home-page offers), so the CRM refuses those enquiries. On 23 December 2026 the owner judged that a CRM depending on the CMS or the website is the wrong design.

## Options considered

1. **The CRM owns its lists.** Statuses and services live in the CRM's own database. The website only sends enquiries in. An enquiry from this website about a service the CRM has never seen adds that service to the CRM's list.
2. **The CRM reads the CMS (ADR-0019 as planned).** One source for services, but the CRM depends on the website being up and on a saved copy.
3. **Keep Sanity until the CRM work.** Nothing to build now, but enquiries for new offers stay lost and Sanity can't be retired.

## Decision

Chosen: **option 1** (owner, 23 December 2026). Owner's picks: no stopgap entries in Sanity (Q2), ask before every change to the CRM on the server (Q3), status changes are made by Claude on request until the CRM dashboard has a screen for them (Q4).

- Lead statuses are CRM business. They are copied from Sanity once and then kept only in the CRM database, which allows one default and refuses deleting the default or a status enquiries use.
- Services: the CRM keeps its own list. An enquiry carrying this website's key (`CRM_LEAD_KEY` here, `WEBSITE_LEAD_KEY` in the CRM) may add a service the CRM doesn't know. Without the key, the service must already be in the list.
- The website passes on the visitor's address (the one nginx added) with the key, so the CRM counts its request limit per visitor (REQ-043).
- The CMS's Lead statuses list is no longer read by anything. Since 23 December 2026 it is hidden from the CMS menu (#297): CRM admins add, edit, reorder and turn off statuses and services in the CRM dashboard's Settings. Its code and data stay.

## Consequences

- A CMS or website problem can't stop the CRM. If the CRM is down, the form already shows the phone and WhatsApp contacts.
- REQ-040 and REQ-041 are reworded to this design. REQ-042 stays as built in the CMS, and the CRM now enforces the same rules in its own database.
- A service renamed in the CMS keeps its old title in the CRM until someone changes it there. Accepted: the web name (slug) links them.
