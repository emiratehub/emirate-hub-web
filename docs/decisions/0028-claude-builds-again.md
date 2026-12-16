---
status: Accepted
date: 2026-12-16
deciders: fasluolassery
requirements: []
issue: "#98"
---

# ADR-0028: Go back to Claude building

Replaces [ADR-0027](0027-antigravity-builds-claude-reviews.md).

## Context and problem

From Phase 4 Task 5, Antigravity was to build each task and Claude to review it (ADR-0027). On Task 5, Antigravity stopped partway for a long time without finishing. How do we carry on?

## Options considered

1. Keep the Antigravity way and restart it
2. Go back to Claude building, keeping Antigravity's unfinished work after a full review
3. Go back to Claude building and redo the work from scratch

## Decision

Chosen: **option 2**, by the owner.

Claude builds and checks each task again, as before ADR-0027, and can merge once every check has passed (ADR-0022). Antigravity's Task 5 work was reviewed, checked and finished in #97. The phase still ends with one independent review of the whole phase.

## Consequences

- Good: work keeps moving, and the Task 5 work wasn't wasted
- Cost: the builder and the reviewer are the same again until the end-of-phase review
