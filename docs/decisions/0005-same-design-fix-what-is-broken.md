---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-006, REQ-007, REQ-014, REQ-015, REQ-020, REQ-021, REQ-023, REQ-030, REQ-031, REQ-032, REQ-044]
issue: "#1"
---

# ADR-0005: Keep the design and fix what is broken

## Context and problem

Should the website change while the CMS changes?

## Options considered

1. Copy as is
2. Same design, fix what is broken
3. Redesign

## Decision

Chosen: **option 2**. Known faults shouldn't carry over, and a redesign at the same time would hide the cause of any drop in enquiries.

## Consequences

- Good: the new site can be compared with the old one
- Cost: every visible difference needs approval
