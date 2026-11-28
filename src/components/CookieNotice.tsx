import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CONSENT, getCookie, setConsent } from '../cookies'

export const OPEN_COOKIE_NOTICE = 'wms:cookie-notice'

/** Asks once, on the landing and sign in pages where the cookie is used. The footer's "Cookie settings" link opens it again. */
export default function CookieNotice() {
  const [open, setOpen] = useState(() => getCookie(CONSENT) === null)
  const { pathname } = useLocation()

  useEffect(() => {
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_COOKIE_NOTICE, reopen)
    return () => window.removeEventListener(OPEN_COOKIE_NOTICE, reopen)
  }, [])

  if (!open || !['/', '/login'].includes(pathname)) return null
  const answer = (yes: boolean) => {
    setConsent(yes)
    setOpen(false)
  }
  return (
    <section className="cookie" aria-label="Cookie choice">
      <p>Can this site keep one cookie with your last username, so the sign in form is filled in next time? Nothing tracks you.</p>
      <div className="actions">
        <button onClick={() => answer(false)}>No thanks</button>
        <button className="primary" onClick={() => answer(true)}>Allow</button>
      </div>
    </section>
  )
}
