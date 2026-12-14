---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-022, REQ-062]
issue: "#1"
---

# ADR-0014: Give Payload its own MongoDB database

## Context and problem

Where does Payload keep its data?

## Options considered

1. Its own MongoDB database and login
2. The CRM's database
3. PostgreSQL

## Decision

Chosen: **option 1**. Neither app can touch the other's data, so the planned CRM flush can't reach website content.

## Consequences

- Good: the setup from `ainorax-web` can be reused
- Cost: both databases still share one MongoDB setup
- Follow-up: daily backups and a practised restore
