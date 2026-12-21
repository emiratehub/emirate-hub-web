import { expect, test } from '@playwright/test'

// ADR-0029 Q94 (#216): the Google map on the About page loads straight away, whatever the cookie choice.
for (const answer of [null, 'no', 'yes'] as const) {
  test(`REQ-053 (Q94): with ${answer ? `"${answer}"` : 'no answer'}, the About map shows with no click, and the note under it`, async ({ page, context }) => {
    if (answer) await context.addCookies([{ name: 'eh-consent', value: answer, url: 'http://localhost:3020' }])
    await page.goto('/about')
    const map = page.locator('iframe[src*="maps.google.com"]')
    await map.scrollIntoViewIfNeeded()
    await expect(map).toHaveCount(1)
    await expect(page.getByText('A sample map note.')).toBeVisible()
    await expect(page.getByRole('button', { name: /show map/i })).toHaveCount(0)
  })
}
