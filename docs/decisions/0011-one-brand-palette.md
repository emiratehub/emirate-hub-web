---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-012]
issue: "#1"
---

# ADR-0011: Use one brand palette

## Context and problem

Sanity held 169 colour settings, with only 21 different colours.

## Options considered

1. Colours in code
2. One palette in Payload
3. Colours on every section

## Decision

Chosen: **option 2**. Admins keep control of the colours without cluttered forms.

## Consequences

- Good: one change updates the whole site
- Cost: a section can't have its own special colour
- Follow-up: the owner approves the list of merged shades first
