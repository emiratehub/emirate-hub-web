import { expect, test } from '@playwright/test'

// #244: the readable-red rule for `text-primary` sat outside Tailwind's layers, so it beat `hover:text-white`.
// The home page's All services button turned red on hover with red words on it, and the words vanished.
test.use({ viewport: { width: 1280, height: 800 } })

test('REQ-023 (#244): the home page All services button has white words on hover', async ({ page }) => {
  await page.goto('/')
  const button = page.getByRole('button', { name: 'All services' }).first()
  await button.scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)
  const colour = () => button.evaluate((element) => getComputedStyle(element).color)
  await expect.poll(colour).not.toBe('rgb(255, 255, 255)')
  await button.hover()
  await expect.poll(colour, { timeout: 3000 }).toBe('rgb(255, 255, 255)')
})
