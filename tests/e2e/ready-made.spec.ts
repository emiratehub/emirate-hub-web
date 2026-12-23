import { expect, test } from '@playwright/test'

const TRACKERS = /googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|facebook\.com\/tr/

test('REQ-070: pages are served ready-made, not put together on each visit', async ({ request }) => {
  for (const path of ['/', '/about', '/services', '/blog']) {
    await request.get(path)
    const second = await request.get(path)
    expect(second.status(), path).toBe(200)
    expect(second.headers()['x-nextjs-cache'], path).toBe('HIT')
  }
})

test('REQ-053: with ready-made pages, nothing from Google or Meta loads before Accept, and it loads straight after', async ({ page }) => {
  const asked: string[] = []
  await page.route(TRACKERS, (route) => {
    asked.push(route.request().url())
    return route.abort()
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(asked).toEqual([])
  expect(await page.locator('script#google-tag-manager, script#meta-pixel').count()).toBe(0)

  await page.getByRole('button', { name: 'Accept' }).click()
  await page.waitForLoadState('networkidle')
  await expect.poll(() => asked.join(' ')).toMatch(/googletagmanager\.com/)
  expect(asked.join(' ')).toMatch(/connect\.facebook\.net/)
})

test('REQ-053: after Reject, other pages load nothing from Google or Meta', async ({ page }) => {
  const asked: string[] = []
  await page.route(TRACKERS, (route) => {
    asked.push(route.request().url())
    return route.abort()
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Reject' }).click()
  await page.waitForLoadState('networkidle')
  await page.goto('/about')
  await page.waitForLoadState('networkidle')
  expect(asked).toEqual([])
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('REQ-070: made-up service and post addresses answer 404 with the 404 page, never 500 (#303)', async ({ request }) => {
  const addresses = ['/services/made-up-service', '/blog/made-up-post', '/services/Not%20A%20Name!', `/blog/${'a'.repeat(200)}`]
  const notFound = await (await request.get('/no-such-page-at-all')).text()
  for (const address of addresses) {
    const response = await request.get(address)
    expect(response.status(), address).toBe(404)
    // The same 404 page as any unknown address, apart from the per-request parts.
    expect((await response.text()).length, address).toBeGreaterThan(notFound.length / 2)
  }
  // A real page is still kept.
  await request.get('/services/company-setup')
  expect((await request.get('/services/company-setup')).headers()['x-nextjs-cache']).toBe('HIT')
})
