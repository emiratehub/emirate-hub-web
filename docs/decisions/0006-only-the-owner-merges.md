---
status: Superseded by ADR-0022
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0006: Let only the owner merge

## Context and problem

Who reviews and merges pull requests?

## Options considered

1. Only the owner
2. Any teammate approves
3. A teammate approves, then the owner merges

## Decision

Chosen: **option 1**. The owner makes every decision. The merge counts as the approval, because GitHub doesn't let people approve their own pull requests.

## Consequences

- Good: nothing goes in unseen
- Cost: work waits when the owner is busy (accepted risk)
