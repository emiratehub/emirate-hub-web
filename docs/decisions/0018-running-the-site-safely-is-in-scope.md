---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-008, REQ-043, REQ-050, REQ-051, REQ-052, REQ-053, REQ-054, REQ-056, REQ-062, REQ-063, REQ-064, REQ-065]
issue: "#1"
---

# ADR-0018: Include running the site safely

## Context and problem

Planning covered how we build, but not enough about running the site afterwards.

## Options considered

1. Add all seven areas
2. Leave some until after launch

## Decision

Chosen: **option 1**. The areas are an admin action log, security, privacy, search ranking, alerts, quality targets, and handover guides.

## Consequences

- Good: the site can be run and recovered by someone else
- Cost: more work before launch
- Accepted risks: no staging site, one person who merges and releases, and one server for the website, CRM and API
