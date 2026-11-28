import { expect, test } from '@playwright/test'
import { loginUI } from './helpers'

test.use({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true })

test('map and load dialog fit a phone screen', async ({ page }) => {
  await loginUI(page, 'technician')
  await expect(page.locator('[data-testid^="cell-"]')).toHaveCount(25)
  await expect(page.getByTestId('cell-A1')).toContainText('Transfer')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)

  await page.getByRole('button', { name: 'Load pallet' }).click()
  const box = await page.getByRole('dialog', { name: 'Load pallet' }).boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(375)
})
