import { expect, test, type Page } from '@playwright/test'

// #190: on the home page, the Testimonials button must bring the enquiry form into view every time. Once a click had
// put #contact-us in the address, the browser saw a second click as the same address, and the button did nothing.
test.use({ viewport: { width: 1280, height: 400 } })

// #248: the click starts a smooth scroll, and the form counts as in view as soon as it starts to show. Wait for the
// scroll to stop before the next round, or the scroll still running pulls the page back while the test moves it.
const scrollStops = async (page: Page) => {
  let last = -1
  await expect
    .poll(async () => {
      const now = await page.evaluate(() => window.scrollY)
      const still = now === last
      last = now
      return still
    }, { intervals: [150], timeout: 5000 })
    .toBe(true)
}

test('REQ-066 (#190, #248): the Testimonials button scrolls to the enquiry form, the second time too', async ({ page }) => {
  await page.goto('/')
  const form = page.locator('#contact-us')
  const testimonials = page.locator('section', { has: page.getByRole('heading', { name: 'Kind words' }) })
  const button = testimonials.getByRole('button', { name: 'Contact us', exact: true })
  for (const time of ['first', 'second']) {
    // Put the button at the top of a short window, so the form above it is out of view before the click.
    await button.evaluate((element) => element.scrollIntoView({ block: 'start' }))
    await expect(form, `before the ${time} click`).not.toBeInViewport()
    await button.click()
    await expect(form, `after the ${time} click`).toBeInViewport({ timeout: 5000 })
    await scrollStops(page)
  }
})

// #203: the price card buttons became plain links (the section is made on the server), so check them the same way.
test('REQ-066 (#203): a price card\'s button scrolls to the enquiry form with its service chosen, the second time too', async ({ page }) => {
  await page.goto('/')
  const form = page.locator('#contact-us')
  const choose = page.getByRole('link', { name: 'Choose' }).first()
  for (const time of ['first', 'second']) {
    await choose.evaluate((element) => element.scrollIntoView({ block: 'start' }))
    await expect(form, `before the ${time} click`).not.toBeInViewport()
    await choose.click()
    await expect(form, `after the ${time} click`).toBeInViewport({ timeout: 5000 })
    await scrollStops(page)
  }
  await expect(page).toHaveURL(/slug=starter-licence/)
  await expect(form.locator('select').first()).toHaveValue('starter-licence')
})
