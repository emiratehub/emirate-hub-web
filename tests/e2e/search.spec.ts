import { expect, test } from '@playwright/test'

// The browser tests run without SITE_ENV=live, like every server but the live one.

test('REQ-073: a test server keeps search engines out of everything', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Disallow: /')
  expect(robots).not.toContain('Allow: /')
  expect(robots).not.toContain('Sitemap:')
})

test('REQ-075: the defaults and the canonical address are in the page\'s code', async ({ page }) => {
  await page.goto('/about')
  await expect(page.locator('meta[name="google-site-verification"]')).toHaveAttribute('content', 'sample-google-code-123')
  await expect(page.locator('meta[name="msvalidate.01"]')).toHaveAttribute('content', 'SAMPLEBING123')
  await expect(page.locator('meta[name="twitter:site"]')).toHaveAttribute('content', '@samplecompany')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/about$/)
  await expect(page).toHaveTitle(/ \| Sample Company$/)
})
