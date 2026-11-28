// Small preference cookies. Nothing here tracks anyone; the login token stays in localStorage.
//   wms_consent  "yes" or "no", the visitor's answer to the cookie notice (kept either way, 180 days)
//   wms_user     last username typed on the sign-in page, only after "yes", so the field is prefilled next time

const DAYS = 180

export function getCookie(name: string): string | null {
  const hit = document.cookie.split('; ').find((c) => c.startsWith(name + '='))
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null
}

export function setCookie(name: string, value: string, days = DAYS) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax${secure}`
}

export const deleteCookie = (name: string) => {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`
}

export const CONSENT = 'wms_consent'
export const LAST_USER = 'wms_user'
export const consented = () => getCookie(CONSENT) === 'yes'

/** Remember a preference only when the visitor said yes. */
export function rememberUser(username: string) {
  if (consented()) setCookie(LAST_USER, username)
}

export function setConsent(yes: boolean) {
  setCookie(CONSENT, yes ? 'yes' : 'no')
  if (!yes) deleteCookie(LAST_USER)
}
