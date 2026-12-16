---
status: Superseded by ADR-0028
date: 2026-12-16
deciders: fasluolassery
requirements: []
issue: "#95"
---

# ADR-0027: Antigravity builds, Claude reviews

Changes [ADR-0022](0022-claude-can-merge-too.md): it adds Antigravity as the tool that builds the work.

## Context and problem

Until Phase 4 Task 4, Claude both built and checked each task. Who builds and who reviews from here on?

## Options considered

1. Claude builds and reviews, as before
2. Antigravity builds, Claude writes the prompts and reviews

## Decision

Chosen: **option 2**, by the owner, from Phase 4 Task 5 on.

1. Claude writes one prompt per task from the plan, with the files, the checks it must pass and these rules.
2. The owner gives it to Antigravity. Antigravity builds on its own branch, runs the tests and opens the pull request with `Closes #N`.
3. Claude reviews the pull request: the code against the plan and spec, the tests, all five checks, and the pages in a browser against the live site.
4. When the review is clean and every check has passed, Claude merges (ADR-0022). Otherwise Claude writes a short fix prompt and the owner gives it to Antigravity.

Antigravity never merges, never releases and never decides for the owner. The phase still ends with one independent review of the whole phase.

## Consequences

- Good: the builder and the reviewer are different tools, so the review is a real second look
- Cost: each fix takes a round trip through the owner
- Claude only sees what lands in the pull request, not how Antigravity got there
