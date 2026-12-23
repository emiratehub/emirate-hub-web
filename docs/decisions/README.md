# Decisions

One file per decision (ADR). Anyone can propose one, but only the owner accepts it. To change an accepted decision, write a new ADR that replaces it.

To add one, copy [the template](0000-template.md) and use the next free number.

How GitHub enforces ADR-0006 and ADR-0007: [repo rules](../runbooks/repo-rules.md).

| ADR | Decision | Status | Date |
|---|---|---|---|
| [0001](0001-repos-in-emiratehub-org.md) | Keep the repos in the emiratehub organisation | Accepted | 2026-12-14 |
| [0002](0002-payload-inside-the-website-app.md) | Run Payload inside the website app | Accepted | 2026-12-14 |
| [0003](0003-three-separate-repos.md) | Keep three separate repos | Accepted | 2026-12-14 |
| [0004](0004-how-each-repo-moves.md) | Move each repo with its history | Accepted | 2026-12-14 |
| [0005](0005-same-design-fix-what-is-broken.md) | Keep the design and fix what is broken | Accepted | 2026-12-14 |
| [0006](0006-only-the-owner-merges.md) | Let only the owner merge | Superseded by 0022 | 2026-12-14 |
| [0007](0007-public-repos-on-the-free-plan.md) | Use public repos on the free plan | Accepted | 2026-12-14 |
| [0008](0008-backend-is-public-too.md) | Make the CRM backend public too | Accepted | 2026-12-14 |
| [0009](0009-tests-for-what-matters.md) | Test what matters | Accepted | 2026-12-14 |
| [0010](0010-no-staging-site.md) | Launch without a staging site | Accepted | 2026-12-14 |
| [0011](0011-one-brand-palette.md) | Use one brand palette | Accepted | 2026-12-14 |
| [0012](0012-fixed-sections.md) | Keep sections fixed | Accepted | 2026-12-14 |
| [0013](0013-admin-and-editor-roles.md) | Have two roles: admin and editor | Accepted | 2026-12-14 |
| [0014](0014-separate-mongodb-database.md) | Give Payload its own MongoDB database | Accepted | 2026-12-14 |
| [0015](0015-images-in-private-s3.md) | Store images in private S3 storage | Accepted | 2026-12-14 |
| [0016](0016-owner-approves-each-release.md) | Have the owner approve each release | Accepted | 2026-12-14 |
| [0017](0017-working-rules.md) | Follow one set of working rules | Accepted | 2026-12-14 |
| [0018](0018-running-the-site-safely-is-in-scope.md) | Include running the site safely | Accepted | 2026-12-14 |
| [0019](0019-crm-keeps-a-saved-copy-of-its-lists.md) | Keep a saved copy of the CRM's lists | Superseded by 0032 | 2026-12-14 |
| [0020](0020-launch-in-three-steps.md) | Launch in three steps | Accepted | 2026-12-14 |
| [0021](0021-smaller-decisions.md) | Settle the smaller questions together | Accepted | 2026-12-14 |
| [0022](0022-claude-can-merge-too.md) | Let Claude merge pull requests too | Accepted | 2026-12-14 |
| [0023](0023-payload-base-settings.md) | Choose how accounts, images and the action log work | Accepted | 2026-12-14 |
| [0024](0024-content-model.md) | Choose how content is stored, published and protected | Accepted | 2026-12-14 |
| [0026](0026-website.md) | Choose how the website reads, previews and tracks | Accepted | 2026-12-15 |
| [0027](0027-antigravity-builds-claude-reviews.md) | Antigravity builds, Claude reviews | Superseded by 0028 | 2026-12-16 |
| [0028](0028-claude-builds-again.md) | Go back to Claude building | Accepted | 2026-12-16 |
| [0029](0029-cms-and-website-improvements.md) | Choose how the CMS and website improve in Phase 4B | Accepted | 2026-12-17 |
| [0030](0030-releases-and-running-the-site.md) | Choose how releases are built, shipped and watched (Phase 6) | Accepted | 2026-12-21 |
| [0031](0031-claude-connector.md) | Manage the CMS through a Claude connector (Phase 9) | Accepted | 2026-12-22 |
| [0032](0032-crm-owns-its-lists.md) | The CRM owns its own lists (Plan v2) | Accepted | 2026-12-23 |
| [0033](0033-cms-owns-services.md) | The CMS owns services; the CRM keeps a copy it is sent | Accepted | 2026-12-23 |
