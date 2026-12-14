---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-013, REQ-024]
issue: "#1"
---

# ADR-0015: Store images in private S3 storage

## Context and problem

Where do uploaded images live?

## Options considered

1. Private S3 storage, served through the website
2. The server's disk
3. Cloudinary

## Decision

Chosen: **option 1**. Images survive a server failure, and the setup is proven in `ainorax-web`.

## Consequences

- Good: deleted files can be recovered
- Cost: needs an AWS account
- Follow-up: decide which AWS account, before Phase 6
