import { expect, test } from '@playwright/test'
import { API, apiToken, auth, loginUI, occupiedLocations } from './helpers'

test('auditor is read-only in the UI and the API enforces it', async ({ page, request }) => {
  const token = await apiToken(request, 'auditor')
  const [occupied] = await occupiedLocations(request, token)

  await loginUI(page, 'auditor')
  await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0)
  if (occupied) {
    await page.getByTestId(`cell-${occupied}`).click()
    await expect(page.getByTestId('details')).toContainText(`${occupied} · Occupied`)
    await expect(page.getByRole('button', { name: /^Unload/ })).toHaveCount(0)
  }

  // Bypass the UI: the backend must still refuse.
  const load = await request.post(`${API}/api/pallets/load/`, {
    headers: auth(token),
    data: { pallet_number: 'AUD-1', barcode: 'AUD-0001', product_name: 'x', quantity: 1, location: 'E5' },
  })
  expect(load.status()).toBe(403)
  const unload = await request.post(`${API}/api/locations/${occupied ?? 'B2'}/unload/`, { headers: auth(token) })
  expect(unload.status()).toBe(403)
  expect(await occupiedLocations(request, token)).toContain(occupied)
})

test('auditor dashboard shows live counts and seven days of history', async ({ page, request }) => {
  const token = await apiToken(request, 'auditor')
  const counts = (await (await request.get(`${API}/api/warehouse/`, { headers: auth(token) })).json()).counts

  await loginUI(page, 'auditor')
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByTestId('stat-occupied')).toContainText(String(counts.occupied))
  await expect(page.getByTestId('stat-free')).toContainText(String(counts.free))
  await expect(page.getByTestId('history-chart').locator('.recharts-bar-rectangle').first()).toBeVisible()
  const rows = page.getByRole('table', { name: 'Daily occupancy values' }).locator('tbody tr')
  await expect(rows).toHaveCount(7)
  // Today's history point is the live count.
  await expect(rows.last().locator('td').nth(1)).toHaveText(String(counts.occupied))
})

test('technician cannot open the dashboard or user admin', async ({ page, request }) => {
  await loginUI(page, 'technician')
  await page.goto('/app/dashboard')
  await expect(page.getByRole('alert')).toContainText('cannot open this page')
  await page.goto('/app/users')
  await expect(page.getByRole('alert')).toContainText('cannot open this page')

  const token = await apiToken(request, 'technician')
  expect((await request.get(`${API}/api/dashboard/`, { headers: auth(token) })).status()).toBe(403)
  expect((await request.get(`${API}/api/users/`, { headers: auth(token) })).status()).toBe(403)
})

test('shuttle page shows the values stored in the database', async ({ page, request }) => {
  const token = await apiToken(request, 'technician')
  const shuttle = await (await request.get(`${API}/api/shuttle/`, { headers: auth(token) })).json()
  await loginUI(page, 'technician')
  await page.getByRole('link', { name: 'Shuttle', exact: true }).click()
  await expect(page.getByTestId('shuttle-id')).toHaveText(shuttle.identifier)
  await expect(page.getByTestId('shuttle-battery')).toHaveText(`${shuttle.battery_percent}%`)
  await expect(page.getByTestId('shuttle')).toContainText(shuttle.status)
})
