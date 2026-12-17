import { expect, test } from '@playwright/test'

// The seed fills "Site text" with made-up wording (tests/e2e/seed.ts).

test('REQ-066: the shared texts come from Site text', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sample cookies' })).toBeVisible()
  await expect(page.getByText('A sample cookie question.')).toBeVisible()
  await page.getByRole('button', { name: 'Reject' }).click()
  const footer = page.locator('footer')
  await expect(footer.getByText('Sample links', { exact: true })).toBeVisible()
  await expect(footer.getByText('Sample office', { exact: true })).toBeVisible()
  await expect(footer.getByRole('button', { name: 'Sample cookie settings' })).toBeVisible()
  await expect(page.getByPlaceholder('Sample name')).toBeVisible()
  await expect(page.getByPlaceholder('Sample email')).toBeVisible()

  await page.goto('/no-such-page')
  await expect(page.getByText('Sample badge')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sample home' })).toBeVisible()
})

test('REQ-066: a 60-character Arabic send button fits a 375-pixel phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  const send = page.getByRole('button', { name: /أرسل طلبك/ })
  await send.scrollIntoViewIfNeeded()
  await expect(send).toBeVisible()
  const fits = await send.evaluate((button) => {
    const box = button.getBoundingClientRect()
    return { right: box.right, width: document.documentElement.clientWidth, overflow: button.scrollWidth - button.clientWidth }
  })
  expect(fits.right).toBeLessThanOrEqual(fits.width)
  expect(fits.overflow).toBeLessThanOrEqual(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('REQ-082: a post shows its author\'s name, photo, role, bio and LinkedIn', async ({ page }) => {
  await page.goto('/blog/a-sample-guide')
  await expect(page.getByText('Sample Writer').first()).toBeVisible()
  await expect(page.getByText('Sample Role').first()).toBeVisible()
  await expect(page.getByTestId('author-bio')).toHaveText('A made-up short bio.')
  await expect(page.getByRole('link', { name: /^Sample Writer:/ })).toHaveAttribute('href', 'https://www.linkedin.com/in/sample-writer')
})

/** Q56: long or Arabic labels wrap instead of overflowing on a phone, and set their own direction. */
const fitsPhone = async (locator: import('@playwright/test').Locator) => {
  await locator.scrollIntoViewIfNeeded()
  return locator.evaluate((el) => {
    const box = el.getBoundingClientRect()
    const screen = document.documentElement.clientWidth + 0.5
    // A chip sits in a row that scrolls sideways, so it must only be no wider than the screen.
    const inScroller = getComputedStyle(el.parentElement as Element).overflowX === 'auto'
    const right = inScroller ? box.width <= screen : box.right <= screen
    const label = el.querySelector('[dir]') ?? el.closest('[dir]')
    return { right, overflow: el.scrollWidth - el.clientWidth <= 0, dir: label?.getAttribute('dir') ?? null }
  })
}

test('REQ-066: long Arabic labels on the blog and service pages fit a 375-pixel phone (Q56)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/blog')
  const chip = page.getByRole('button', { name: /أرسل طلبك/ }).first()
  expect(await fitsPhone(chip)).toEqual({ right: true, overflow: true, dir: 'auto' })
  const readArticle = page.getByText(/أرسل طلبك/).filter({ hasNot: page.getByRole('button') }).last()
  expect(await fitsPhone(readArticle)).toEqual({ right: true, overflow: true, dir: 'auto' })

  await page.goto('/services/company-setup')
  const row = page.getByTestId('overview-row').filter({ hasText: /أرسل طلبك/ })
  expect(await fitsPhone(row)).toMatchObject({ right: true, overflow: true })
  expect(await row.locator('[dir="auto"]').count()).toBe(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
