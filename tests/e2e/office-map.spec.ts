import { expect, test } from '@playwright/test'

// ADR-0026 W15 (#107): the Google map on the About page loads only after a click on "Show map", or once tracking is accepted.
const googleRequests = (page: import('@playwright/test').Page) => {
  const seen: string[] = []
  page.on('request', (request) => {
    if (/google\.com|gstatic\.com|googleapis\.com/.test(new URL(request.url()).hostname)) seen.push(request.url())
  })
  return seen
}

for (const answer of [null, 'no'] as const) {
  test(`REQ-053: with ${answer ? `"${answer}"` : 'no answer'}, nothing loads from Google until "Show map" is clicked`, async ({ page, context }) => {
    if (answer) await context.addCookies([{ name: 'eh-consent', value: answer, url: 'http://localhost:3020' }])
    const seen = googleRequests(page)
    await page.goto('/about')
    const show = page.getByRole('button', { name: 'Show map' })
    await show.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    await expect(page.locator('iframe[src*="google"]')).toHaveCount(0)
    // #193 (ADR-0029 Q77): the still map picture from our own site shows behind the button.
    await expect(page.locator('section').filter({ has: show }).locator('img[alt="Sample picture 7"]')).toBeVisible()
    expect(seen).toEqual([])
    await show.click()
    await expect(page.locator('iframe[src*="maps.google.com"]')).toHaveCount(1)
  })
}

test('REQ-053: once tracking is accepted, the map shows straight away', async ({ page, context }) => {
  await context.addCookies([{ name: 'eh-consent', value: 'yes', url: 'http://localhost:3020' }])
  await page.goto('/about')
  await expect(page.locator('iframe[src*="maps.google.com"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Show map' })).toHaveCount(0)
})
