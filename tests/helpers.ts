import { expect, type APIRequestContext, type Page } from '@playwright/test'

export type Role = 'admin' | 'auditor' | 'technician'

export const UI = (process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '')
export const API = (process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')

/** Demo credentials come only from EVAL_* env vars; nothing is hard-coded. */
export function creds(role: Role) {
  const username = process.env[`EVAL_${role.toUpperCase()}_USERNAME`] || `demo_${role}`
  const password = process.env[`EVAL_${role.toUpperCase()}_PASSWORD`]
  if (!password) throw new Error(`EVAL_${role.toUpperCase()}_PASSWORD is not set`)
  return { username, password }
}

export async function loginUI(page: Page, role: Role) {
  const { username, password } = creds(role)
  await page.context().addCookies([{ name: 'wms_consent', value: 'no', url: UI }]) // survives clearCookies() in a test
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByTestId('current-user')).toContainText(username)
}

export async function apiToken(request: APIRequestContext, role: Role) {
  const res = await request.post(`${API}/api/auth/login/`, { data: creds(role) })
  expect(res.ok()).toBeTruthy()
  return (await res.json()).token as string
}

export const auth = (token: string) => ({ Authorization: `Token ${token}` })

export async function freeLocations(request: APIRequestContext, token: string): Promise<string[]> {
  const res = await request.get(`${API}/api/warehouse/`, { headers: auth(token) })
  const body = await res.json()
  return body.locations.filter((l: { kind: string; pallet: unknown }) => l.kind === 'storage' && !l.pallet).map((l: { code: string }) => l.code)
}

export async function occupiedLocations(request: APIRequestContext, token: string): Promise<string[]> {
  const res = await request.get(`${API}/api/warehouse/`, { headers: auth(token) })
  const body = await res.json()
  return body.locations.filter((l: { pallet: unknown }) => l.pallet).map((l: { code: string }) => l.code)
}

/** Unique per run so reruns against the same database never collide. */
export const uniqueId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`.toUpperCase()

export async function apiLoad(request: APIRequestContext, token: string, location: string) {
  const id = uniqueId('E2E')
  const res = await request.post(`${API}/api/pallets/load/`, {
    headers: auth(token),
    data: { pallet_number: id, barcode: `BC-${id}`, product_name: 'E2E test item', quantity: 3, location },
  })
  expect(res.status()).toBe(201)
  return id
}

/** Test cleanup: free a location we used, ignoring "already empty". */
export async function apiUnload(request: APIRequestContext, token: string, location: string) {
  await request.post(`${API}/api/locations/${location}/unload/`, { headers: auth(token) })
}
