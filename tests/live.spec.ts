import { expect, test } from '@playwright/test'
import { apiLoad, apiToken, apiUnload, freeLocations, loginUI } from './helpers'

test('a change made in another session appears on the map within five seconds', async ({ browser, request }) => {
  const token = await apiToken(request, 'technician')
  const [target] = await freeLocations(request, token)
  test.skip(!target, 'warehouse is full')

  const watcher = await browser.newContext()
  const page = await watcher.newPage()
  try {
    await loginUI(page, 'auditor')
    const cell = page.getByTestId(`cell-${target}`)
    await expect(cell).toHaveAttribute('data-state', 'free')

    await apiLoad(request, token, target) // the "other session"
    await expect(cell).toHaveAttribute('data-state', 'occupied', { timeout: 5_000 })

    await apiUnload(request, token, target)
    await expect(cell).toHaveAttribute('data-state', 'free', { timeout: 5_000 })
  } finally {
    await apiUnload(request, token, target)
    await watcher.close()
  }
})
