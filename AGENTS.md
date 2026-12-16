<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Rules for AI tools in this repo

This repo is the Emirate Hub website (Next.js), which is moving from Sanity to Payload CMS. [`docs/spec.md`](docs/spec.md) is the source of truth. Read it, and the decisions your issue names, before writing code.

## Never

- Push to `main` or publish a release. Only the owner (`fasluolassery`) releases.
- Merge a pull request before every check has passed. Claude can merge after that (ADR-0022). Other AI tools, Antigravity included, can't merge.
- Make a decision for the owner, however small. Open a Decision issue with the options and a recommendation, then wait.
- Commit secrets, server details or customer data. This repo is public, and so are its issues and pull requests.
- Submit the live enquiry form while testing. It can create a real enquiry.
- Change the live site, its server, the old repos or the Sanity content. Reading public pages is fine.
- Switch off a check or a lint rule to get a pull request through.

## How work flows

1. **Requirement:** every need has a `REQ-001` style ID in [`docs/requirements.md`](docs/requirements.md).
2. **Decision:** every choice has an accepted ADR in [`docs/decisions/`](docs/decisions/README.md).
3. **Issue:** one per piece of work. Stay inside it. If you find something else, write it down under "Found, not fixed" in the pull request.
4. **Branch:** `type/issue-short-name`, for example `feat/12-services`.
5. **Commit:** Conventional Commits. Scopes: `cms`, `web`, `crm`, `access`, `db`, `ci`, `docs`, `deps`, `repo`.
6. **Pull request:** use the template, say `Closes #N`, list the requirements and show evidence. Merge it once every check passes.
7. **Test:** name the requirement in the test title, for example `it('REQ-004: an editor cannot delete a service', …)`.
8. **Trace:** update [`docs/traceability.md`](docs/traceability.md), and the status in `docs/requirements.md`.

IDs are permanent and never reused.

## Who builds and who reviews (ADR-0027)

From Phase 4 Task 5 on, Antigravity builds each task from a prompt Claude writes. Antigravity works on its own branch, runs the tests and opens the pull request. Claude reviews it, and merges once the review is clean and every check has passed. If something is unclear or needs a choice, stop and say so in the pull request instead of guessing.

## Working here

- Use npm and the Node version in `.nvmrc`.
- Write in plain English: short sentences and everyday words.
- Say what you checked and what you didn't. Never claim a check passed unless you ran it.
