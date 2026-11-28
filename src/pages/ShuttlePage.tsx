import { api } from '../api'
import { formatTime } from '../format'
import type { Shuttle } from '../types'
import { usePolling } from '../usePolling'

export default function ShuttlePage() {
  const { data, error } = usePolling(() => api<Shuttle>('/api/shuttle/'), 5000)
  if (!data) return error ? <p className="notice error" role="alert">{error}</p> : <p className="loading">Loading…</p>
  return (
    <div>
      <h1>Shuttle status</h1>
      <section className="card shuttle" data-testid="shuttle">
        <dl>
          <dt>Identifier</dt><dd data-testid="shuttle-id">{data.identifier}</dd>
          <dt>Status</dt><dd><span className={`badge ${data.status}`}>{data.status}</span></dd>
          <dt>Battery</dt>
          <dd>
            <meter min={0} max={100} low={20} high={60} optimum={100} value={data.battery_percent} aria-label="Battery" />{' '}
            <span data-testid="shuttle-battery">{data.battery_percent}%</span>
          </dd>
          <dt>Last updated</dt><dd>{formatTime(data.updated_at)}</dd>
        </dl>
      </section>
      <p className="muted">Values are stored in the database. Editing and battery simulation are out of scope.</p>
    </div>
  )
}
