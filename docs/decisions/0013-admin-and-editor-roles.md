---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-042]
issue: "#1"
---

# ADR-0013: Have two roles: admin and editor

## Context and problem

Payload holds settings the CRM depends on. Who may change what?

## Options considered

1. Admin and editor
2. Admin, editor and writer
3. Admin only

## Decision

Chosen: **option 1**. Editors can publish content, while users, lead statuses, brand colours and tracking stay with admins. Only admins can delete a service or change its web name.

## Consequences

- Good: the CRM's lists are protected
- Cost: editors publish without a second check
