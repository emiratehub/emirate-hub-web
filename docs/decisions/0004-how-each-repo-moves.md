---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0004: Move each repo with its history

## Context and problem

How does each repo get into the organisation?

## Options considered

1. Website: new repo with the old history. Backend: transfer. Dashboard: update the existing copy
2. Start empty, without the old history

## Decision

Chosen: **option 1**. Tracing depends on the history.

## Consequences

- Good: every past change can still be traced
- Cost: the live website runs from the old repo until launch, so urgent fixes there must be repeated here
