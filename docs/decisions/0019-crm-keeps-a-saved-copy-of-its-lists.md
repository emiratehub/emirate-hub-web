---
status: Superseded by ADR-0032
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-011, REQ-040, REQ-041, REQ-042]
issue: "#1"
---

# ADR-0019: Keep a saved copy of the CRM's lists

## Context and problem

The backend keeps services and lead statuses only in memory, so a restart while the CMS is down means enquiries are rejected.

## Options considered

1. Ask Payload, and keep the copy in memory only
2. Ask Payload, and save the last good copy in the CRM database
3. Payload sends changes to the backend

## Decision

Chosen: **option 2**. An enquiry must never be rejected because the CMS is down.

## Consequences

- Good: the CRM keeps working through a restart
- Cost: the CRM flush must keep or refill the copy
- Follow-up: service and status web names stay exactly the same
