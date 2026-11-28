import { expect, test } from '@playwright/test'
import { apiLoad, apiToken, apiUnload, freeLocations, loginUI } from './helpers'

// Display settings and map search change only how the map looks, so the auditor (read-only) can use them.
test.describe('display settings and map search', () => {
  let token: string
  let location: string | undefined
  let pallet: string

  test.beforeEach(async ({ request }) => {
    token = await apiToken(request, 'technician')
    ;[location] = await freeLocations(request, token)
    test.skip(!location, 'warehouse is full')
    pallet = await apiLoad(request, token, location!)
  })

  test.afterEach(async ({ request }) => {
    if (location) await apiUnload(request, token, location)
  })

  test('search highlights the matching pallet and cell labels follow the setting', async ({ page }) => {
    await loginUI(page, 'auditor')
    const cell = page.getByTestId(`cell-${location}`)
    await expect(cell).toContainText(pallet)

    await page.getByPlaceholder('Find pallet, barcode or product').fill(pallet)
    await expect(page.getByTestId('search-count')).toHaveText('1 match')
    await expect(cell).toHaveClass(/match/)

    await page.getByText('Display').click()
    await page.getByLabel('Quantity').check()
    await expect(cell).toContainText('Qty 3')
    await expect(cell).not.toContainText(pallet)
  })

  test('theme choice is applied and survives a reload', async ({ page }) => {
    await loginUI(page, 'auditor')
    const shell = page.locator('.shell')
    await expect(shell).toHaveAttribute('data-theme', 'dark')

    await page.getByText('Display').click()
    await page.getByLabel('Light').check()
    await page.getByLabel('Compact').check()
    await expect(shell).toHaveAttribute('data-theme', 'light')
    await expect(shell).toHaveAttribute('data-density', 'compact')

    await page.reload()
    await expect(shell).toHaveAttribute('data-theme', 'light')
    await expect(shell).toHaveAttribute('data-density', 'compact')
  })
})
