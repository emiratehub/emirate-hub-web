---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-010, REQ-011, REQ-040]
issue: "#1"
---

# ADR-0002: Run Payload inside the website app

## Context and problem

How far should Payload go, and where should it run?

## Options considered

1. Payload inside the website's Next.js app
2. Payload as its own app
3. Payload replaces the CRM too

## Decision

Chosen: **option 1**. There is little content, the setup is proven in `ainorax-web`, and the CRM already works.

## Consequences

- Good: one app to run, and pages read content directly
- Cost: the CRM backend depends on the website app for two lists (see ADR-0019)
