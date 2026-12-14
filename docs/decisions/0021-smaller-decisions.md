---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-032, REQ-050, REQ-053, REQ-054, REQ-063, REQ-064]
issue: "#1"
---

# ADR-0021: Settle the smaller questions together

## Context and problem

Writing the spec raised eight smaller questions.

## Options considered

1. Accept the proposed answers
2. Change some of them

## Decision

Chosen: **option 1**. The owner accepted all eight.

| # | Question | Decision |
|---|---|---|
| C1 | Why leave Sanity? | Owning the content and admin panel directly |
| C2 | How long are enquiries kept? | 24 months after the last activity, then removed. Needs a legal check |
| C3 | Who gets asked for tracking consent? | Every visitor, with nothing loaded until they agree. This will lower the visitor numbers you see in Analytics |
| C4 | Speed and accessibility targets? | Google's "good" level for Core Web Vitals on phones, and WCAG 2.2 AA |
| C5 | What happens to the empty blog? | Hide it from the menu, home page and sitemap until the first post. The address keeps working |
| C6 | Fix the repeated brand in page titles? | Yes |
| C7 | How long is the action log kept? | 12 months |
| C8 | Who gets the alerts? | The owner, by email |

## Consequences

- Follow-up: C2 and the legal pages need a check by someone qualified
- Cost of C3: Analytics counts only visitors who agree
