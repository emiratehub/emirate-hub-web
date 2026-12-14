# Working on this repo

The rules in [`AGENTS.md`](AGENTS.md) apply to people and AI tools alike. The main ones:

- Every change starts with an issue, and each pull request closes one.
- All checks must pass, and then the owner or Claude merges.
- Only the owner makes decisions. If something is undecided, open a Decision issue.
- This repo is public. Never put passwords, server details or customer data in code, issues or pull requests.

## Set up

You need the Node version in `.nvmrc`.

```bash
npm ci
npm run dev
```

The site runs at http://localhost:3000 and needs no settings to show content. Payload and the tests also need a local database: see [local setup](docs/runbooks/local-setup.md). The enquiry form needs a CRM backend address in `BACKEND_API_URL`. Use a local backend for testing, never the live one.

## Make a change

1. Pick an issue, or open one.
2. Create a branch named `type/issue-short-name`, for example `fix/8-robots`.
3. Commit with [Conventional Commits](https://www.conventionalcommits.org), for example `fix(web): serve robots.txt`.
4. Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run check:traceability` and `npm run build`.
5. Open a pull request and fill in the template.

## Found a security problem?

Don't open an issue. Use **Report a vulnerability** on the repo's Security tab, which only the maintainers can see.
