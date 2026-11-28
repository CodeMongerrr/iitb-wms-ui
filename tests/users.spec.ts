import { expect, test } from '@playwright/test'
import { loginUI, uniqueId } from './helpers'

test('admin creates a technician, who can log in until access is removed', async ({ page, browser }) => {
  const username = uniqueId('tech').toLowerCase()
  const password = `pw-${uniqueId('x')}-long`

  await loginUI(page, 'admin')
  await page.getByRole('link', { name: 'Users' }).click()
  const form = page.getByRole('form', { name: 'Create user' })
  await form.getByLabel('Username').fill(username)
  await form.getByLabel('Password').fill(password)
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

    page.once('dialog', (d) => d.accept())
    await row.getByRole('button', { name: 'Remove access' }).click()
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
  await form.getByLabel('Password').evaluate((el) => el.removeAttribute('minlength'))
  await form.getByLabel('Password').fill('short')
  await form.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('alert')).toContainText('too short')
})
