import { api } from '../api'
import { formatTime } from '../format'
import type { Shuttle } from '../types'
import { usePolling } from '../usePolling'

export default function ShuttlePage() {
  const { data, error } = usePolling(() => api<Shuttle>('/api/shuttle/'), 5000)
  if (!data) return error ? <p className="notice error" role="alert">{error}</p> : <p className="loading">Loading…</p>
  return (
    <div>
      <div className="title-row">
        <div>
          <h1>Shuttle status</h1>
          <p className="sub">The one shuttle that carries every pallet between A1 and its slot.</p>
        </div>
      </div>
      <div className="shuttle-grid" data-testid="shuttle">
        <section className="card battery">
          <h2>Battery</h2>
          <span className="figure" data-testid="shuttle-battery">{data.battery_percent}%</span>
          <div className="bar" role="meter" aria-label="Battery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.battery_percent}>
            <span className={data.battery_percent < 20 ? 'low' : ''} style={{ width: `${data.battery_percent}%` }} />
          </div>
        </section>
        <section className="card shuttle">
          <h2>Details</h2>
          <dl>
            <dt>Identifier</dt><dd className="num" data-testid="shuttle-id">{data.identifier}</dd>
            <dt>Status</dt><dd><span className={`pill ${data.status}`}>{data.status}</span></dd>
            <dt>Last updated</dt><dd>{formatTime(data.updated_at)}</dd>
          </dl>
          <p className="muted">Stored in the database. Editing and battery simulation are out of scope for this build.</p>
        </section>
      </div>
    </div>
  )
}
