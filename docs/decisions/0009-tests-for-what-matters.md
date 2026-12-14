---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0009: Test what matters

## Context and problem

What must pass before a pull request can be merged?

## Options considered

1. Basics only: build, types, lint, secret scan, issue link
2. Basics, plus a test for each requirement that can be tested
3. The second option, plus a minimum coverage percentage

## Decision

Chosen: **option 2**. Every requirement gets proof, without tests written only to reach a number.

## Consequences

- Good: a requirement that stops working is noticed
- Cost: more work per feature
