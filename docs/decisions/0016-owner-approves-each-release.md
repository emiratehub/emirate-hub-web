---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-060, REQ-061]
issue: "#1"
---

# ADR-0016: Have the owner approve each release

## Context and problem

How does a merged change reach the live site?

## Options considered

1. Live as soon as it is merged
2. Merged, then released when the owner approves
3. By hand on the server

## Decision

Chosen: **option 2**. With no staging site, this is the last check before the public sees a change.

## Consequences

- Good: each release has a version, a list of changes and an approver
- Cost: one extra step per release
