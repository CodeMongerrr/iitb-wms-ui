import { expect, test } from '@playwright/test'
import { apiLoad, apiToken, apiUnload, freeLocations, loginUI, occupiedLocations, uniqueId } from './helpers'

test.describe('technician stock workflows', () => {
  let token: string
  const used: string[] = []

  test.beforeEach(async ({ request }) => {
    token = await apiToken(request, 'technician')
  })

  test.afterEach(async ({ request }) => {
    for (const location of used.splice(0)) await apiUnload(request, token, location)
  })

  test('load a pallet through the dialog, inspect it, then unload it', async ({ page, request }) => {
    const [target] = await freeLocations(request, token)
    test.skip(!target, 'warehouse is full')
    used.push(target)
    const id = uniqueId('PW')

    await loginUI(page, 'technician')
    const cell = page.getByTestId(`cell-${target}`)
    await expect(cell).toHaveAttribute('data-state', 'free')
    const before = await page.getByTestId('map-counts').textContent()

    await page.getByRole('button', { name: 'Load pallet' }).click()
    const dialog = page.getByRole('dialog', { name: 'Load pallet' })
    await dialog.getByLabel('Pallet number').fill(id)
    await dialog.getByLabel('Barcode').fill(`BC-${id}`)
    await dialog.getByLabel('Item / product name').fill('Playwright widgets')
    await dialog.getByLabel('Quantity').fill('12')
    await dialog.getByLabel('Destination').selectOption(target)
    await dialog.getByRole('button', { name: 'Load' }).click()

    await expect(page.getByRole('status')).toContainText(`Loaded ${id} into ${target}`)
    await expect(dialog).toBeHidden()
    await expect(cell).toHaveAttribute('data-state', 'occupied')
    await expect(cell).toContainText('Occupied')
    await expect(page.getByTestId('map-counts')).not.toHaveText(before!)
    const details = page.getByTestId('details')
    await expect(details).toContainText(`${target} · Occupied`)
    await expect(page.getByTestId('detail-pallet')).toHaveText(id)
    await expect(details).toContainText('Playwright widgets')
    await expect(details).toContainText('12')

    // Unload asks for confirmation in the panel. Cancel first and check nothing changed.
    await page.getByRole('button', { name: `Unload ${target}` }).click()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(cell).toHaveAttribute('data-state', 'occupied')
    await page.getByRole('button', { name: `Unload ${target}` }).click()
    await page.getByRole('button', { name: 'Confirm unload' }).click()
    await expect(page.getByRole('status')).toContainText(`Unloaded ${id} from ${target} to A1`)
    await expect(cell).toHaveAttribute('data-state', 'free')
  })

  test('duplicate pallet number is refused and the map is unchanged', async ({ page, request }) => {
    const [first, second] = await freeLocations(request, token)
    test.skip(!second, 'need two free locations')
    used.push(first)
    const existing = await apiLoad(request, token, first)

    await loginUI(page, 'technician')
    await page.getByRole('button', { name: 'Load pallet' }).click()
    const dialog = page.getByRole('dialog', { name: 'Load pallet' })
    await dialog.getByLabel('Pallet number').fill(existing)
    await dialog.getByLabel('Barcode').fill(`BC-${uniqueId('X')}`)
    await dialog.getByLabel('Item / product name').fill('Should not load')
    await dialog.getByLabel('Quantity').fill('1')
    await dialog.getByLabel('Destination').selectOption(second)
    await dialog.getByRole('button', { name: 'Load' }).click()

    await expect(dialog.getByRole('alert')).toContainText(`Pallet ${existing} is already in the warehouse`)
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId(`cell-${second}`)).toHaveAttribute('data-state', 'free')
  })

  test('the API refuses loading into an occupied location or A1', async ({ request }) => {
    const [occupied] = await occupiedLocations(request, token)
    test.skip(!occupied, 'no occupied location')
    for (const location of [occupied, 'A1']) {
      const res = await request.post(`${process.env.API_BASE_URL || 'http://127.0.0.1:8000'}/api/pallets/load/`, {
        headers: { Authorization: `Token ${token}` },
        data: { pallet_number: uniqueId('NO'), barcode: uniqueId('BC'), product_name: 'x', quantity: 1, location },
      })
      expect(res.status()).toBe(400)
      expect((await res.json()).location).toBeTruthy()
    }
  })
})
