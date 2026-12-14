---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-055]
issue: "#1"
---

# ADR-0007: Use public repos on the free plan

## Context and problem

GitHub's free plan doesn't enforce rules on private repos.

## Options considered

1. Private repos on a paid plan
2. Private repos on the free plan
3. Public repos on the free plan

## Decision

Chosen: **option 3**. The owner wants full enforcement at no cost.

## Consequences

- Good: failing or unreviewed changes can't be merged
- Cost: anyone can read the code, docs and issues, so they must never hold secrets, server details or customer data
