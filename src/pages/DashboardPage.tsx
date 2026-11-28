import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api'
import { formatTime } from '../format'
import type { Dashboard } from '../types'
import { usePolling } from '../usePolling'

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

export default function DashboardPage() {
  const { data, error } = usePolling(() => api<Dashboard>('/api/dashboard/'), 5000)
  if (!data) return error ? <p className="notice error" role="alert">{error}</p> : <p className="loading">Loading…</p>
  const pct = Math.round((data.counts.occupied / data.counts.capacity) * 100)

  return (
    <div className="dashboard">
      <h1>Auditor dashboard</h1>
      <div className="stats">
        <div className="card stat" data-testid="stat-occupied"><span>Occupied</span><strong>{data.counts.occupied}</strong></div>
        <div className="card stat" data-testid="stat-free"><span>Free</span><strong>{data.counts.free}</strong></div>
        <div className="card stat"><span>Capacity</span><strong>{data.counts.capacity}</strong></div>
        <div className="card stat"><span>Utilisation</span><strong>{pct}%</strong></div>
      </div>

      <section className="card">
        <h2>Occupancy, last 7 days</h2>
        <p className="muted">
          Each bar is the number of storage locations occupied at the end of that day (23:59 IST). Today's bar is the
          live count right now.
        </p>
        <div className="chart" data-testid="history-chart">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.history.map((d) => ({ ...d, day: shortDate(d.date) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" fontSize={12} />
              <YAxis domain={[0, data.counts.capacity]} allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#c0392b" />
              <Bar dataKey="free" name="Free" stackId="a" fill="#27ae60" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="table compact" aria-label="Daily occupancy values">
          <thead><tr><th>Date</th><th>Occupied</th><th>Free</th></tr></thead>
          <tbody>
            {data.history.map((d) => (
              <tr key={d.date}><td>{d.date}</td><td>{d.occupied}</td><td>{d.free}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Stock by product</h2>
          <table className="table">
            <thead><tr><th>Product</th><th>Pallets</th><th>Quantity</th></tr></thead>
            <tbody>
              {data.by_product.map((p) => (
                <tr key={p.product_name}><td>{p.product_name}</td><td>{p.pallets}</td><td>{p.quantity}</td></tr>
              ))}
              {data.by_product.length === 0 && <tr><td colSpan={3} className="muted">No stock</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2>Recent shuttle moves</h2>
          <table className="table" data-testid="recent-operations">
            <thead><tr><th>When</th><th>Move</th><th>Pallet</th><th>By</th></tr></thead>
            <tbody>
              {data.recent_operations.map((op) => (
                <tr key={op.id}>
                  <td>{formatTime(op.created_at)}</td>
                  <td>{op.kind === 'load' ? `A1 → ${op.location}` : `${op.location} → A1`}</td>
                  <td>{op.pallet_number}</td>
                  <td>{op.user ?? 'n/a'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Pallets in stock</h2>
        <div className="scroll-x">
          <table className="table" data-testid="stored-pallets">
            <thead><tr><th>Location</th><th>Pallet</th><th>Barcode</th><th>Product</th><th>Qty</th><th>Loaded</th></tr></thead>
            <tbody>
              {data.stored_pallets.map((p) => (
                <tr key={p.id}>
                  <td>{p.location}</td><td>{p.pallet_number}</td><td>{p.barcode}</td>
                  <td>{p.product_name}</td><td>{p.quantity}</td><td>{formatTime(p.loaded_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
