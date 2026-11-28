import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { FloorMark } from '../components/Icons'
import { getCookie, LAST_USER, rememberUser } from '../cookies'

export default function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [params] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // The landing page can hand over a username; otherwise use the remembered one (only kept with consent).
  const initialUser = params.get('username') ?? getCookie(LAST_USER) ?? ''

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/app'} replace />

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username')).trim()
    setBusy(true)
    setError(null)
    try {
      await login(username, String(form.get('password')))
      rememberUser(username)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <figure className="login-art">
        <img src="/img/automated-storage-and-retrieval-system.jpg" width="1400" height="788" alt="A pallet shuttle carrying a pallet down the aisle of an automated rack store" />
        <figcaption>A pallet shuttle in an automated rack store, the kind of machine this console models.</figcaption>
      </figure>
      <div className="login-side">
        <Link to="/" className="back">Shuttle WMS home</Link>
        <FloorMark size={40} />
        <div>
          <h1>Sign in to the console</h1>
          <p className="lede">Use a demo account. Technicians move pallets, auditors read the floor and its history, admins manage people.</p>
        </div>
        <form onSubmit={onSubmit}>
          <label>
            Username
            <input name="username" autoComplete="username" required autoFocus={!initialUser} defaultValue={initialUser} />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required autoFocus={!!initialUser} />
          </label>
          {error && <p className="notice error" role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  )
}
