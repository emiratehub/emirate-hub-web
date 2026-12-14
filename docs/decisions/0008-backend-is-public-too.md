---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-055]
issue: "#1"
---

# ADR-0008: Make the CRM backend public too

## Context and problem

The backend was private. Should it follow ADR-0007?

## Options considered

1. All three repos public
2. Backend stays private

## Decision

Chosen: **option 1**. The same enforced rules apply everywhere. Leads are in the database, not the repo.

## Consequences

- Good: no repo relies on people remembering the rules
- Follow-up: the backend stays private until its pre-publication check is done
