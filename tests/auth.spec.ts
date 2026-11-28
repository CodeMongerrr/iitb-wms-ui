import { expect, test } from '@playwright/test'
import { creds, loginUI } from './helpers'

test('wrong password is rejected with a visible message', async ({ page }) => {
  await page.goto('/app')
  await expect(page).toHaveURL(/\/login$/) // protected route redirects
  await page.getByLabel('Username').fill(creds('technician').username)
  await page.getByLabel('Password').fill('definitely-not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid username or password')
  await expect(page).toHaveURL(/\/login$/)
})

test('each role sees only the navigation it is allowed', async ({ page }) => {
  const expected = {
    admin: ['Map', 'Shuttle', 'Dashboard', 'Users'],
    auditor: ['Map', 'Shuttle', 'Dashboard'],
    technician: ['Map', 'Shuttle'],
  } as const
  for (const role of ['admin', 'auditor', 'technician'] as const) {
    await page.context().clearCookies()
    await page.goto('/login')
    await page.evaluate(() => localStorage.clear())
    await loginUI(page, role)
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText([...expected[role]])
  }
})
