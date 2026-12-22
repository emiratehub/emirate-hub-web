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

test('REQ-076, REQ-077: the page carries the Brand icon, the business details and breadcrumbs', async ({ page }) => {
  await page.goto('/about')
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', /\/pictures\//)
  const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(' ')
  expect(data).toContain('"@type":"AccountingService"')
  expect(data).toContain('"name":"Sample City"')
  expect(data).toContain('"@type":"BreadcrumbList"')
  expect(data).not.toContain('Emirate Hub')
})

test('REQ-080: a listed address redirects', async ({ page }) => {
  const response = await page.request.get('/sample-old-page', { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toMatch(/\/about$/)
  await page.goto('/sample-old-page')
  await expect(page).toHaveURL(/\/about$/)
})

test('REQ-030 (#291): no link on the main pages is only "Read more" or "Learn more": each names where it goes', async ({ page }) => {
  for (const path of ['/', '/services', '/services/company-setup', '/blog']) {
    await page.goto(path)
    const vague = await page.locator('a[href]').evaluateAll((links) =>
      links
        .map((link) => (link.textContent ?? '').replace(/\s+/g, ' ').trim())
        .filter((words) => /^(read more|learn more|more|click here|here|choose|read article)$/i.test(words)),
    )
    expect(vague, path).toEqual([])
  }
})
