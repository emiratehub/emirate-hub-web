import { expect, test, type Page } from '@playwright/test'

// #252: the cookie banner is part of the page made in advance, so on a phone it shows with the page instead of
// after the scripts load (it was the page's largest paint, at 3.6 s). The seed's banner title is "Sample cookies".

/** The page as it looks before its scripts run: they are never loaded (the CSS still is). The inline script still runs. */
const withoutScripts = async (page: Page) => {
  await page.route(/\/_next\/static\/.*\.js(\?|$)/, (route) => route.abort())
  await page.goto('/')
}

test('REQ-053 (#252): with no answer yet, the banner shows before the scripts run', async ({ page }) => {
  await withoutScripts(page)
  await expect(page.getByRole('heading', { name: 'Sample cookies' })).toBeVisible()
})

for (const answer of ['yes', 'no']) {
  test(`REQ-053 (#252): after "${answer}", the banner never shows, not even before the scripts run`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'eh-consent', value: answer, url: baseURL! }])
    await withoutScripts(page)
    await expect(page.locator('[data-consent-banner]')).toBeAttached()
    await expect(page.getByRole('heading', { name: 'Sample cookies' })).toBeHidden()

    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Sample skip link' })).toBeAttached()
    await expect(page.getByRole('heading', { name: 'Sample cookies' })).toBeHidden()
  })
}

test('REQ-053 (#252): "Cookie settings" opens the banner again after an answer', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'eh-consent', value: 'no', url: baseURL! }])
  await page.goto('/')
  await page.locator('footer').getByRole('button', { name: 'Sample cookie settings' }).click()
  await expect(page.getByRole('heading', { name: 'Sample cookies' })).toBeVisible()
})
