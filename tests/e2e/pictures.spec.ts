import { expect, test } from '@playwright/test'

// REQ-072 (Q23): phones up to 767 px, tablets 768 to 1023 px, desktops from 1024 px.
const screens = [
  { name: 'phone', width: 375, expected: /hero-phone-/, notExpected: /hero-tablet-/ },
  { name: 'tablet', width: 800, expected: /hero-tablet-/, notExpected: /hero-phone-/ },
  { name: 'desktop', width: 1440, expected: /sample-20-/, notExpected: /hero-(phone|tablet)-/ },
]

for (const screen of screens) {
  test(`REQ-072: each screen loads its own picture (${screen.name})`, async ({ page }) => {
    const loaded: string[] = []
    page.on('response', (res) => {
      if (res.url().includes('/pictures/')) loaded.push(res.url())
    })
    await page.setViewportSize({ width: screen.width, height: 800 })
    await page.goto('/')
    await expect.poll(() => page.evaluate(() => Array.from(document.images).map((img) => img.currentSrc).join(' '))).toMatch(screen.expected)
    expect(loaded.join(' ')).not.toMatch(screen.notExpected)
  })
}

test('REQ-072: the hero sends no picture wider than the screen needs', async ({ page }) => {
  const loaded: string[] = []
  page.on('response', (res) => {
    if (res.url().includes('/pictures/')) loaded.push(new URL(res.url()).pathname)
  })
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(loaded.length).toBeGreaterThan(0)
  // Every sample picture is 1200 px wide, with 480 and 768 px WebP copies. A phone never needs the original.
  expect(loaded.filter((path) => !path.endsWith('.webp'))).toEqual([])
})

test('REQ-072 (#291): the header and footer logos load a copy sized to the logo, not to the screen', async ({ page }) => {
  // On a wide screen the logo is at most 320 px wide, so the 480 px copy is enough. Before #291 it loaded the original.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const header = page.locator('nav img').first()
  await expect.poll(() => header.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/-480x\d+\.webp$/)
  const footer = page.locator('footer img').first()
  await footer.scrollIntoViewIfNeeded()
  await expect.poll(() => footer.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/-480x\d+\.webp$/)
})
