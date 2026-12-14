---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#19"
---

# ADR-0022: Let Claude merge pull requests too

Replaces [ADR-0006](0006-only-the-owner-merges.md), and the parts of [ADR-0017](0017-working-rules.md) about who merges.

## Context and problem

Only the owner could merge, so finished work waited for them even when every check had passed. Who merges pull requests?

## Options considered

1. Only the owner
2. The owner or Claude, after all checks pass

## Decision

Chosen: **option 2**, by the owner.

This covers merging only. The owner still makes every decision and approves each release (ADR-0016). Nobody pushes straight to `main` or rewrites its history.

## Consequences

- Good: finished work doesn't wait
- Cost: a change can reach `main` before the owner has read it. Releases are still a separate step, so it can't reach visitors without them
- Claude works through the owner's GitHub login, so GitHub shows both as `fasluolassery`
