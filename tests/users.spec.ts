import { expect, test } from '@playwright/test'
import { API, loginUI, uniqueId } from './helpers'

test('admin creates a technician, who can log in until access is removed', async ({ page, browser }) => {
  const username = uniqueId('tech').toLowerCase()
  const password = `pw-${uniqueId('x')}-long`

  await loginUI(page, 'admin')
  await page.getByRole('link', { name: 'Users' }).click()
  const form = page.getByRole('form', { name: 'Create user' })
  await form.getByLabel('Username').fill(username)
  await form.getByLabel('Password', { exact: true }).fill(password)
  await form.getByLabel('Role').selectOption('technician')
  await form.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('status')).toContainText(`Created ${username}`)
  const row = page.getByTestId(`user-${username}`)
  await expect(row).toContainText('Active')

  // The new user signs in from a separate browser session and can operate stock.
  const other = await browser.newContext()
  const otherPage = await other.newPage()
  try {
    await otherPage.goto('/login')
    await otherPage.getByLabel('Username').fill(username)
    await otherPage.getByLabel('Password').fill(password)
    await otherPage.getByRole('button', { name: 'Sign in' }).click()
    await expect(otherPage.getByRole('button', { name: 'Load pallet' })).toBeVisible()

    await row.getByRole('button', { name: 'Remove access' }).click()
    await row.getByRole('button', { name: 'Confirm remove' }).click()
    await expect(row).toContainText('Removed')

    // Their token was revoked: the next poll returns 401 and the app goes back to login.
    await expect(otherPage).toHaveURL(/\/login$/, { timeout: 6_000 })
    await otherPage.getByLabel('Username').fill(username)
    await otherPage.getByLabel('Password').fill(password)
    await otherPage.getByRole('button', { name: 'Sign in' }).click()
    await expect(otherPage.getByRole('alert')).toContainText('Invalid username or password')
  } finally {
    await other.close()
  }
})

test('admin cannot create a user with a short password', async ({ page }) => {
  await loginUI(page, 'admin')
  await page.getByRole('link', { name: 'Users' }).click()
  const form = page.getByRole('form', { name: 'Create user' })
  await form.getByLabel('Username').fill(uniqueId('short').toLowerCase())
  // Bypass the browser's minlength check to prove the API validates too.
  await form.getByLabel('Password', { exact: true }).evaluate((el) => el.removeAttribute('minlength'))
  await form.getByLabel('Password', { exact: true }).fill('short')
  await form.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('alert')).toContainText('too short')
})

test('admin resets a password in the row, and the old password stops working', async ({ page, request }) => {
  const username = uniqueId('reset').toLowerCase()
  const first = `pw-${uniqueId('a')}-long`
  const second = `pw-${uniqueId('b')}-long`

  await loginUI(page, 'admin')
  await page.getByRole('link', { name: 'Users' }).click()
  const form = page.getByRole('form', { name: 'Create user' })
  await form.getByLabel('Username').fill(username)
  await form.getByLabel('Password', { exact: true }).fill(first)
  await form.getByRole('button', { name: 'Create' }).click()
  const row = page.getByTestId(`user-${username}`)
  await expect(row).toContainText('Active')

  await row.getByRole('button', { name: 'Reset password' }).click()
  await row.getByLabel('New password', { exact: true }).fill(second)
  await row.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toContainText(`Password reset for ${username}`)

  const login = (password: string) => request.post(`${API}/api/auth/login/`, { data: { username, password } })
  expect((await login(first)).status()).toBe(400)
  expect((await login(second)).ok()).toBeTruthy()
})
