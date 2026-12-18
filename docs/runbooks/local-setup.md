# Run the website and Payload on your computer

You need Docker and the Node version in `.nvmrc`.

1. Install the packages: `npm ci`
2. Copy the settings file: `cp .env.example .env.local`
3. Make a secret with `openssl rand -hex 32`, and paste it after `PAYLOAD_SECRET=` in `.env.local`
4. Start the database: `npm run db:up`
5. Make your own admin account: `npm run create-admin`
6. Start the site: `npm run dev`

The website is at <http://localhost:3000> and Payload is at <http://localhost:3000/admin>.

The website still reads its content from Sanity. Nothing you do in this Payload changes the live site.

## Everyday commands

| To | Run |
|---|---|
| Stop the database and keep its content | `npm run db:down` |
| Stop the database and **delete** its content | `docker compose down --volumes` |
| Make another admin, for example if every admin is locked out | `npm run create-admin` |
| Run the tests (the database must be running) | `npm test` |
| Run the browser tests, on their own made-up website | With `DATABASE_URL` set to an empty database such as `…/emirate-hub-e2e`: `npm run e2e:seed`, `npm run e2e:build`, then `npm run e2e`. They keep their saved copy and pictures in `.e2e/`, so your own site's `content-copy/` and `media/` are never touched |
| Update Payload's generated files after changing a collection | `npm run generate:types` and `npm run generate:importmap` |

## If something goes wrong

- **"DATABASE_URL is not set" or "PAYLOAD_SECRET must be…":** check `.env.local` against `.env.example`.
- **The database stops during tests:** run `npm run db:up` again. It also applies the file limit in `docker-compose.yml`.
- **The database doesn't start:** something else may be using port 27018.
- **Signing in does nothing:** open the site at the address in `SITE_URL`. `127.0.0.1` and `localhost` count as different sites.
