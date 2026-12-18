import { expect, test } from '@playwright/test'

// #190: on the home page, the Testimonials button must bring the enquiry form into view, like the other buttons, even
// when the address already ends in #contact-us (after another enquiry button, or from a shared link). The browser
// ignored a second visit to the same address, so the button did nothing.
test('REQ-066 (#190): the Testimonials button scrolls to the enquiry form, even when the address already ends in #contact-us', async ({ page }) => {
  await page.goto('/#contact-us')
  const testimonials = page.locator('section', { has: page.getByRole('heading', { name: 'Kind words' }) })
  const button = testimonials.getByRole('button', { name: 'Contact us', exact: true })
  await button.scrollIntoViewIfNeeded()
  await expect(page.locator('#contact-us')).not.toBeInViewport()
  await button.click()
  await expect(page.locator('#contact-us')).toBeInViewport({ timeout: 5000 })
})
