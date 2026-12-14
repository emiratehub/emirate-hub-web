---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0010: Launch without a staging site

## Context and problem

Where are changes tried before they go live?

## Options considered

1. A staging address for the website
2. No staging: test locally, then replace the live website

## Decision

Chosen: **option 2**. This is the owner's choice, made after a recommendation for staging.

## Consequences

- Good: nothing extra to host
- Cost: the live server is the first real run (accepted risk)
- Follow-up: rehearse the full production build locally, and keep the old website ready to switch back to
