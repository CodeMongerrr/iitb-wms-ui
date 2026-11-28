import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import type { ManagedUser } from '../types'
import { usePolling } from '../usePolling'

type Flash = { kind: 'success' | 'error'; text: string } | null

export default function UsersPage() {
  const { data, error, refresh } = usePolling(() => api<ManagedUser[]>('/api/users/'), 10000)
  const [flash, setFlash] = useState<Flash>(null)
  const [showPassword, setShowPassword] = useState(false)
  // One row at a time can be in a "reset password" or "confirm remove" state.
  const [pending, setPending] = useState<{ id: number; action: 'reset' | 'remove' } | null>(null)

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action()
      setFlash({ kind: 'success', text: success })
      return true
    } catch (err) {
      setFlash({ kind: 'error', text: err instanceof ApiError ? err.message : 'Request failed' })
      return false
    } finally {
      refresh()
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    const username = String(form.get('username'))
    const ok = await run(
      () => api('/api/users/', { method: 'POST', body: { username, password: form.get('password'), role: form.get('role') } }),
      `Created ${username}.`,
    )
    if (ok) formEl.reset()
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>, user: ManagedUser) {
    event.preventDefault()
    const password = new FormData(event.currentTarget).get('password')
    const ok = await run(
      () => api(`/api/users/${user.id}/set-password/`, { method: 'POST', body: { password } }),
      `Password reset for ${user.username}. Their sessions were ended.`,
    )
    if (ok) setPending(null)
  }

  async function removeAccess(user: ManagedUser) {
    setPending(null)
    await run(() => api(`/api/users/${user.id}/`, { method: 'DELETE' }), `Removed access for ${user.username}.`)
  }

  return (
    <div>
      <div className="title-row">
        <div>
          <h1>Users</h1>
          <p className="sub">Admins add technicians and auditors, change roles and remove access. Removed people keep their history.</p>
        </div>
      </div>
      {flash && <p className={`notice ${flash.kind}`} role={flash.kind === 'error' ? 'alert' : 'status'}>{flash.text}</p>}

      <form className="card inline-form" onSubmit={onCreate} aria-label="Create user">
        <h2>Create user</h2>
        <label>Username<input name="username" required maxLength={150} autoComplete="off" /></label>
        <div className="field">
          <label>
            Password
            <input name="password" type={showPassword ? 'text' : 'password'} required minLength={12} maxLength={128} autoComplete="new-password" />
          </label>
          <label className="check"><input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} /> Show password</label>
        </div>
        <label>
          Role
          <select name="role" defaultValue="technician">
            <option value="technician">Technician</option>
            <option value="auditor">Auditor</option>
          </select>
        </label>
        <button className="primary" type="submit">Create</button>
      </form>

      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="card scroll-x">
        <table className="table" data-testid="users-table">
          <thead><tr><th>Username</th><th>Role</th><th>Access</th><th className="r">Actions</th></tr></thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id} data-testid={`user-${u.username}`}>
                <td>{u.username}</td>
                <td>
                  {u.editable ? (
                    <select
                      aria-label={`Role for ${u.username}`}
                      value={u.role}
                      onChange={(e) => run(() => api(`/api/users/${u.id}/`, { method: 'PATCH', body: { role: e.target.value } }), `${u.username} is now ${e.target.value}.`)}
                    >
                      <option value="technician">technician</option>
                      <option value="auditor">auditor</option>
                    </select>
                  ) : u.role}
                </td>
                <td><span className={`pill ${u.is_active ? 'active' : 'removed'}`}>{u.is_active ? 'Active' : 'Removed'}</span></td>
                <td className="row-actions">
                  {u.editable && pending?.id === u.id && pending.action === 'reset' && (
                    <form className="row-form" onSubmit={(e) => resetPassword(e, u)} aria-label={`New password for ${u.username}`}>
                      <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" aria-label="New password" placeholder="12 or more characters" autoFocus />
                      <button className="primary" type="submit">Save</button>
                      <button type="button" onClick={() => setPending(null)}>Cancel</button>
                    </form>
                  )}
                  {u.editable && pending?.id === u.id && pending.action === 'remove' && (
                    <>
                      <span className="muted">Log {u.username} out and block sign in?</span>
                      <button type="button" onClick={() => setPending(null)}>Cancel</button>
                      <button className="danger" onClick={() => removeAccess(u)}>Confirm remove</button>
                    </>
                  )}
                  {u.editable && pending?.id !== u.id && (
                    <>
                      <button onClick={() => setPending({ id: u.id, action: 'reset' })}>Reset password</button>
                      {u.is_active ? (
                        <button className="danger" onClick={() => setPending({ id: u.id, action: 'remove' })}>Remove access</button>
                      ) : (
                        <button onClick={() => run(() => api(`/api/users/${u.id}/`, { method: 'PATCH', body: { is_active: true } }), `Restored ${u.username}.`)}>Restore</button>
                      )}
                    </>
                  )}
                  {!u.editable && <span className="muted">Managed by server admin</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
