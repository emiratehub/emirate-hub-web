---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-009]
issue: "#1"
---

# ADR-0012: Keep sections fixed

## Context and problem

How much can editors change the page layout?

## Options considered

1. Fixed sections that can be switched on or off
2. Movable sections
3. A full page builder

## Decision

Chosen: **option 1**. The design stays the same and there are few page types.

## Consequences

- Good: pages can't be broken by accident
- Cost: a new page or order needs a developer
