# Emirate Hub Payload migration: roadmap

**Spec:** [`docs/spec.md`](spec.md)

Each phase is a GitHub milestone with its own detailed plan. A phase's plan is written when the phase before it is nearly done, so it rests on what was actually built. The owner approves each plan before work starts.

| Phase | Requirements finished here | Can start when |
|---|---|---|
| 0A. Foundations: website repo | none (REQ-055 starts here) | Now |
| 0B. Foundations: CRM repos | REQ-055 | N1 (dashboard access), N2 (backend check), N3 (how the server updates) |
| 1. Payload base | REQ-001, 005, 013, 050, 051 | 0A is done |
| 2. Content model | REQ-002, 003, 004, 006, 008, 009, 011, 042 | Phase 1 is done |
| 3. Content import | REQ-020, 021, 022, 024 | Phase 2 is done |
| 4. Website | REQ-007, 010, 012, 014, 015, 023, 030, 031, 032, 053, 064 | Phase 3 is done |
| 4B. CMS and website improvements | REQ-015 (changed), 066 to 084 | Phase 4 is done |
| 5. CRM connection | REQ-040, 041, 043, 044, 052, 054 | Phase 2 and 0B are done. Can run beside phases 3 and 4 |
| 6. Ready to launch | REQ-056, 060, 061, 062, 063, 065 | Phases 4 and 5 are done; N3 and N5 are answered |
| 7. Launch | none (runs the three launch steps) | Phase 6 is done; N4 and N6 are answered; the owner says go |
| 8. Close down | none | 30 days after the last launch step |
| 9. Claude connector | REQ-086 to 092 | The website is live (22 December 2026) |

All 60 requirements appear once. REQ-015 was finished in Phase 4 and is reopened in 4B, because the owner changed it. Work on one may begin earlier than the phase that finishes it.

## Detailed plans

| Phase | Plan | State |
|---|---|---|
| 0A | [Issues in the Phase 0A milestone](https://github.com/emiratehub/emirate-hub-web/milestone/1) | Approved 14 December 2026. Done in pull requests #7, #8, #9, #16, #18 and #21. The website half of REQ-055 is done; the backend half is in Phase 0B |
| 1 | [Issues in the Phase 1 milestone](https://github.com/emiratehub/emirate-hub-web/milestone/3) | Approved 14 December 2026. Done in pull requests #33, #36, #37, #38, #40, #41 and #43. Its five requirements are done |
| 2 | [Issues in the Phase 2 milestone](https://github.com/emiratehub/emirate-hub-web/milestone/4) | Approved 14 December 2026. Done in pull requests #54 to #60 and #63. Its eight requirements are done. Small leftovers are in #62 |
| 3 | [Issues in the Phase 3 milestone](https://github.com/emiratehub/emirate-hub-web/milestone/5) | Approved 15 December 2026. Done in pull requests #71 to #75 and #78. Its four requirements are done. Small leftovers are in #77 |
| 4 | [Issues in the Phase 4 milestone](https://github.com/emiratehub/emirate-hub-web/milestone/6) | Approved 15 December 2026. Done in pull requests #90 to #108. Its eleven requirements are done. The Phase 2 leftovers in #62 were fixed in #106, and the review fixes in #108. Two questions wait on the owner: text colour contrast (#104) and the About page map (#107) |
| 4B | [Issues in the Phase 4B milestone](https://github.com/emiratehub/emirate-hub-web/milestone/11). Decided in #113 to #119 and [ADR-0029](decisions/0029-cms-and-website-improvements.md) | Approved 17 December 2026. Done in pull requests #123 to #158. Its twenty requirements are done, with the Phase 3 import leftovers (#77) and the end-of-phase review fixes (#158). Waiting on the owner before launch: a PNG browser icon on Brand, a qualified check of the legal drafts, which services may say "100% Guaranteed" and the Blog page's figures after the final import (one says "2026 Compliance Directives"; #167, A8-18) |
| 9 | [Issues in the Phase 9 milestone](https://github.com/emiratehub/emirate-hub-web/milestone/12). Decided in #257 and [ADR-0031](decisions/0031-claude-connector.md) | Approved 22 December 2026 |
| 0B, and 5 to 8 | Not written yet | |

## What 0B will cover
- Transfer the backend, once its pre-publication check is done.
- Update the dashboard copy, then archive the old ones.
- Put the same rules, checks and templates in both repos.
- Deal with the dashboard's 40 lint errors. 27 of them come from one rule about how screens load data, so the plan will offer the owner a choice between rewriting those and relaxing that rule.
- Decide what happens to the unmerged dashboard branch.
