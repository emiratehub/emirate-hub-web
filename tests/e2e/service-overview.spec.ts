import { expect, test } from '@playwright/test'

// The seed gives "Company Setup" two overview rows, the second highlighted, and "Visas" none.

test('REQ-078: rows show as entered, and a highlighted row gets the badge style', async ({ page }) => {
  await page.goto('/services/company-setup')
  const box = page.getByTestId('service-overview')
  await expect(box.getByRole('heading', { name: 'Sample overviewHeading' })).toBeVisible()
  const rows = box.getByTestId('overview-row')
  // The third row is the long Arabic one (Q56).
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toContainText('Sample time')
  await expect(rows.nth(0)).toContainText('3 to 5 days')
  await expect(rows.nth(0).getByTestId('overview-badge')).toHaveCount(0)
  await expect(rows.nth(1).getByTestId('overview-badge')).toHaveText('Sample badge value')
})

test('REQ-078: no rows means no box', async ({ page }) => {
  await page.goto('/services/visas')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('service-overview')).toHaveCount(0)
  await expect(page.getByText('Sample overviewHeading')).toHaveCount(0)
})
