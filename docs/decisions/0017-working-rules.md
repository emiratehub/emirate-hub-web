---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0017: Follow one set of working rules

## Context and problem

How do we keep work consistent and traceable?

## Options considered

1. The rules below, mostly from `grin-table-web` and `ainorax-web`
2. Agree on rules as we go

## Decision

Chosen: **option 1**. They are already proven in the owner's other projects.

1. `REQ-001` and `ADR-0001` IDs, never reused.
2. One issue per piece of work. CRM-only work goes in its own repo, linked to the main issue.
3. Task, Bug and Decision issue forms.
4. Branches named `type/issue-short-name`.
5. Conventional Commits for commits and PR titles.
6. Squash merge.
7. One GitHub Project across the three repos, with a milestone per phase.
8. `docs/traceability.md`, checked automatically.
9. One `AGENTS.md` per repo. AI tools stay within the issue and never merge, release or make a decision.
10. Dependabot PRs, merged by the owner.
11. Plain English, with no customer data, passwords or server details.

**Changed by [ADR-0022](0022-claude-can-merge-too.md):** Claude can now merge too, including Dependabot PRs.

## Consequences

- Good: anyone can follow a change from need to release
- Cost: small changes need an issue too
