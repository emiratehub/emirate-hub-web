/**
 * #205: the browser tests keep their own saved copy of the content and their own pictures, so a local run
 * never overwrites the practice site's `content-copy/` and `media/`. Used by the seed, `npm run e2e:build`
 * and the test server in playwright.config.ts. A folder already set in the environment wins.
 */
export const E2E_DIRS = { CONTENT_COPY_DIR: '.e2e/content-copy', MEDIA_DIR: '.e2e/media' } as const

type Env = Record<string, string | undefined>

export const withE2eDirs = (env: Env = process.env): Env => {
  // An empty value, as in a copied .env.example, counts as not set.
  for (const [name, value] of Object.entries(E2E_DIRS)) if (!env[name]) env[name] = value
  return env
}
