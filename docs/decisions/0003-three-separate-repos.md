---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: []
issue: "#1"
---

# ADR-0003: Keep three separate repos

## Context and problem

Should the website, CRM dashboard and CRM backend share one repo?

## Options considered

1. Three repos
2. One combined repo

## Decision

Chosen: **option 1**. Most of the work is in the website, so changing how the CRM is deployed isn't worth it. This repo holds the spec, decisions and main issue list.

## Consequences

- Good: the CRM barely changes
- Cost: a change to both the website and the backend needs two linked PRs
