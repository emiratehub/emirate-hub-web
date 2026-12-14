# Repo rules: what GitHub enforces

**Decisions:** [ADR-0022](../decisions/0022-claude-can-merge-too.md), [ADR-0007](../decisions/0007-public-repos-on-the-free-plan.md)
**Turned on:** 14 December 2026 (#4)

## On `main`

| Rule | Effect |
|---|---|
| Pull requests only | Nobody can push straight to `main` |
| Five checks must pass | `Checks`, `Secret scan`, `PR title`, `Commit messages`, `Issue link` |
| Up to date with `main` | A pull request must include the latest `main` before it can be merged |
| Only `fasluolassery` can merge | Other people with write access can open pull requests, but not merge them. Claude merges through this login |
| Admins are included | The owner can't skip the rules either |
| No force pushes or deleting | The history of `main` can't be rewritten |
| Comments settled | Every review conversation must be marked as resolved |

No approval is required, because GitHub doesn't let people approve their own pull requests. The owner or Claude merges once every check passes.

Only squash merging is allowed. That is a setting of the repo, not of the branch.

## See the current rules

On GitHub: **Settings → Branches → main**. Or run:

```bash
gh api repos/emiratehub/emirate-hub-web/branches/main/protection
```

## "This branch is out of date"

Press **Update branch** on the pull request, wait for the checks, then merge.

## Change the rules

1. Open a Decision issue. The owner decides.
2. Record the decision as an ADR.
3. The owner changes the setting on GitHub.
4. Update this page.

If a check is renamed in `.github/workflows/`, change its name in the rules too. Otherwise every pull request waits for a check that never runs.

## In an emergency

Use this only when the rules stop an urgent fix, for example while GitHub's checks are down.

1. Open an issue that says why.
2. **Settings → Branches → main → Edit**, then turn off **Do not allow bypassing the above settings**.
3. Merge the fix.
4. Turn the setting back on **straight away**.
5. Write in the issue what was merged, and run the skipped checks.

## What this doesn't cover

- Repo admins and the organisation's owners can change these settings.
- AI tools using the owner's login look the same as the owner to GitHub. They are held back by [`AGENTS.md`](../../AGENTS.md) and `.claude/settings.json`, which guard against mistakes but aren't a lock. A separate GitHub account for AI tools would be.

## Tested

On 14 December 2026, pull request #15 had a bad title and no linked issue. GitHub reported it as `BLOCKED`, although an admin had opened it. Trying the merge itself wasn't part of the test.
