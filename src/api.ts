const TOKEN_KEY = 'wms_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

/** Fired when the API says the token is no longer valid, so the app can return to login. */
export const UNAUTHORIZED_EVENT = 'wms:unauthorized'

/** DRF errors are {"detail": "..."} or {"field": ["msg", ...]}; flatten both into one message. */
function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>
    if (typeof record.detail === 'string') return new ApiError(status, record.detail)
    const fields: Record<string, string> = {}
    for (const [key, value] of Object.entries(record)) {
      fields[key] = Array.isArray(value) ? value.join(' ') : String(value)
    }
    const message = Object.values(fields).join(' ') || `Request failed (${status})`
    return new ApiError(status, message, fields)
  }
  return new ApiError(status, `Request failed (${status})`)
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Token ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${__API_BASE_URL__}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 401 && token) {
    tokenStore.clear()
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (!response.ok) throw toApiError(response.status, body)
  return body as T
}
