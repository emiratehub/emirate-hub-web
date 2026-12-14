---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0020: Launch in three steps

## Context and problem

How do we switch over?

## Options considered

1. Everything in one go
2. Three steps: website, then CRM lists, then CRM production

## Decision

Chosen: **option 2**. Small steps that can be undone make up for having no staging site.

## Consequences

- Good: a problem points to the step that caused it
- Cost: Sanity stays on throughout, and for 30 days after
- Follow-up: the owner approves each step
