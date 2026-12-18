import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Every kind of page on the made-up website (tests/e2e/seed.ts), and the page for an unknown address.
const PAGES = ['/', '/about', '/services', '/services/company-setup', '/services/accounting-help', '/blog', '/blog/a-sample-guide', '/privacy-policy', '/no-such-page']

// Scrolls to the bottom and back, so sections that appear on scroll have appeared.
const showEverything = async (page: Page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y)
      await new Promise((done) => setTimeout(done, 60))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(1500)
}

// #200: phones too, where sliders, tap targets and sideways strips differ.
const SIZES = [{ name: 'computer', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]

for (const size of SIZES) {
  for (const path of PAGES) {
    test(`REQ-064: ${path} has no WCAG 2.2 AA problems that axe can find, on a ${size.name}`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(path)
      await showEverything(page)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
    })
  }
}

test('REQ-064 (#200): one main area per page, headings in order, and a skip link first', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path)
    await showEverything(page)
    const { violations } = await new AxeBuilder({ page }).withRules(['landmark-no-duplicate-main', 'landmark-main-is-top-level', 'heading-order']).analyze()
    expect(violations.map((v) => `${path} ${v.id}`)).toEqual([])
  }
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toHaveText('Sample skip link')
  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})

test('REQ-053: on a phone, the cookie banner leaves the enquiry form\'s send button free to press', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: 'Cookies' })).toBeVisible()
  const send = page.locator('form button[type="submit"]').first()
  await send.scrollIntoViewIfNeeded()
  const box = await send.boundingBox()
  if (!box) throw new Error('No send button')
  const onTop = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button[type="submit"]') !== null, { x: box.x + box.width / 2, y: box.y + box.height / 2 })
  expect(onTop).toBe(true)
})

test('REQ-053 (#202, Q83): on a phone, the WhatsApp and Call buttons sit above the open cookie banner', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const banner = page.getByRole('dialog', { name: 'Sample cookies' })
  await expect(banner).toBeVisible()
  const quick = page.getByRole('group', { name: 'Sample quick contact' }).or(page.locator('[aria-label="Sample quick contact"]')).first()
  await expect(async () => {
    const [q, b] = [await quick.boundingBox(), await banner.boundingBox()]
    if (!q || !b) throw new Error('missing')
    expect(q.y + q.height).toBeLessThanOrEqual(b.y)
  }).toPass()
})
