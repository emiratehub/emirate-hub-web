---
status: Accepted
date: 2026-12-14
deciders: fasluolassery
requirements: [REQ-001, REQ-005, REQ-013, REQ-050, REQ-051]
issue: "#27"
---

# ADR-0023: Choose how accounts, images and the action log work

## Context and problem

Payload leaves several everyday choices open: how strong passwords must be, how long people stay signed in, and who can see or delete what.

## Options considered and decision

The owner chose the first option in each row when approving the Phase 1 plan.

| # | Question | Chosen | Also considered |
|---|---|---|---|
| P1 | Password rule | At least 12 characters, not a common password, and not containing the person's email name or "emirate" | Shorter, with symbols and numbers |
| P2 | Wrong passwords | 5 wrong tries lock the account for 15 minutes. An admin can unlock it sooner | 10 tries, or a longer lock |
| P3 | How long a sign-in lasts | 7 days. Saving something restarts the clock, and signing out ends it straight away | 24 hours; 30 days; 8 hours, as first proposed |
| P4 | First admin account | Made with a command. The "create first user" web page still shows on an empty database, but refuses to make an account | Leave the web page open |
| P5 | Forgotten passwords | An admin sets a new one, and "Forgot password?" says to ask an admin, until an email service is chosen in Phase 6 | Choose an email service now |
| P6 | Sign-in records | Person, time and result. No IP addresses. An unknown email is recorded only as "unknown account" | Keep IP addresses |
| P7 | Who sees the action log | Admins only | Editors see their own entries |
| P8 | Deleting images | Editors can move images to the bin. Only admins delete them for good | Editors delete for good |
| P9 | Hidden details in photos, such as GPS location | Removed on upload. Added on 2026-12-14, after a test showed visitors could read them | Keep photos exactly as uploaded |

## Technical choices

- Payload 3.96.0, with every Payload package on exactly the same version.
- `ensureIndexes` is on. Without it, the first save on a new database can fail.
- Patched versions of four packages that Payload brings in are set under `overrides` in `package.json`. Remove each one when Payload itself uses a fixed version.
- Images can be PNG, JPEG, WebP or AVIF, up to 10 MB and 50 megapixels. Visitors can view an image but can't list them all, and an image in the bin stops showing on the website.
- A change and its log entry are saved together. If the entry can't be saved, the change is undone. Two exceptions: a failed sign-in gets its usual answer even if it can't be recorded, and an unlock is recorded just after it happens.
- If a picture is being replaced and the database then fails, the old picture is lost, because Payload deletes it first. Everything that can be checked is checked before that.
- Common passwords come from public lists of leaked ones. The repo holds only short fingerprints of them, because the lists are full of offensive words.
- The log holds the names of changed fields, never their values.
- `mongodb+srv://` database addresses are refused. The MongoDB driver that Payload uses has a published hole for them ([GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c)), fixed only in a driver version Payload doesn't support yet. Plain `mongodb://` addresses aren't affected.

## Consequences

- Good: a stranger can't claim the first account, and nobody can quietly remove an image for good
- Cost: people without their password must wait for an admin until Phase 6
- Follow-up: GitHub keeps showing two MongoDB alerts until Payload updates its driver
- Update, 17 December 2026 (#161): Payload 3.97.0 uses MongoDB driver 7.9, so both alerts are fixed. `mongodb+srv://` addresses are still refused; lifting that would be a new decision for the owner.
- Update, 21 December 2026 (#221): the owner lifted it. `mongodb+srv://` addresses are allowed (ADR-0030 Q101).

## Revisit when

Payload supports MongoDB driver 7.9 or later, or an email service is chosen.
