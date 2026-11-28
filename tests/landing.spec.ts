import { expect, test } from '@playwright/test'
import { creds } from './helpers'

test.describe('landing page', () => {
  // Start with no cookies so the cookie notice is shown.
  test.use({ storageState: { cookies: [], origins: [] } })

  test('explains the product, runs the demo floor and links to the console and the author', async ({ page, request, baseURL }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('One shuttle.')
    // The demo floor has 25 positions and A1 is the dock.
    await expect(page.locator('.fm-cell')).toHaveCount(25)
    await expect(page.getByRole('button', { name: 'A1, the transfer dock' })).toBeVisible()
    // Tapping a free slot queues the shuttle for it.
    const free = page.locator('.fm-cell.free').first()
    const code = (await free.locator('.fm-code').textContent())!
    await free.click()
    await expect(page.locator('.fm-status')).toContainText(code)

    await expect(page.getByRole('link', { name: 'Aditya Joshi' })).toHaveAttribute('href', 'https://joshionchain.com')
    await page.getByRole('link', { name: 'Open the console' }).click()
    await expect(page).toHaveURL(/\/login$/)

    const llms = await request.get(`${baseURL}/llms.txt`)
    expect(llms.ok()).toBeTruthy()
    expect(await llms.text()).toContain('# Shuttle WMS')
  })

  test('the closing form hands the chosen username to the sign in page', async ({ page }) => {
    const { username } = creds('technician')
    await page.goto('/')
    await page.getByRole('button', { name: 'No thanks' }).click()
    const form = page.getByRole('form', { name: 'Choose a demo account' })
    await form.getByRole('radio', { name: 'Technician' }).click()
    await form.getByLabel('Username').fill(username)
    await form.getByRole('button', { name: 'Continue to sign in' }).click()
    await expect(page).toHaveURL(/\/login\?username=/)
    await expect(page.getByLabel('Username')).toHaveValue(username)
  })

  test('the username cookie is kept only after the visitor allows it', async ({ page, context }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Allow' }).click()
    const { username, password } = creds('auditor')
    await page.goto('/login')
    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByTestId('current-user')).toContainText(username)
    await page.getByRole('button', { name: 'Log out' }).first().click()
    await page.goto('/login')
    await expect(page.getByLabel('Username')).toHaveValue(username)

    // Changing the answer to "No thanks" forgets it.
    await page.goto('/')
    await page.getByRole('button', { name: 'Cookie settings' }).click()
    await page.getByRole('button', { name: 'No thanks' }).click()
    const names = (await context.cookies()).map((c) => c.name)
    expect(names).toContain('wms_consent')
    expect(names).not.toContain('wms_user')
  })
})
