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
  const busiest = data.history.reduce<Dashboard['history'][number] | null>((top, d) => (!top || d.occupied > top.occupied ? d : top), null)

  return (
    <div className="dashboard">
      <div className="title-row">
        <div>
          <h1>Occupancy</h1>
          <p className="sub">{pct}% of storage in use now. {busiest ? `The busiest of the last 7 days was ${shortDate(busiest.date)} with ${busiest.occupied} pallets.` : ''}</p>
        </div>
      </div>
      <div className="card kpis">
        <div className="kpi occupied" data-testid="stat-occupied"><span>Occupied</span><strong>{data.counts.occupied}</strong></div>
        <div className="kpi free" data-testid="stat-free"><span>Free</span><strong>{data.counts.free}</strong></div>
        <div className="kpi"><span>Capacity</span><strong>{data.counts.capacity}</strong></div>
        <div className="kpi"><span>Utilisation</span><strong>{pct}%</strong></div>
      </div>

      <section className="card chart-card">
        <h2>Occupancy, last 7 days</h2>
        <p className="note">
          Each bar is the number of storage locations occupied at the end of that day (23:59 IST). Today's bar is the
          live count right now.
        </p>
        <div className="chart" data-testid="history-chart">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.history.map((d) => ({ ...d, day: shortDate(d.date) }))}>
              <CartesianGrid stroke="#2a2a2d" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" fontSize={12} stroke="#3a3a3e" tickLine={false} />
              <YAxis domain={[0, data.counts.capacity]} allowDecimals={false} fontSize={12} stroke="#3a3a3e" tickLine={false} width={32} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ background: '#212023', border: 0 }} labelStyle={{ color: '#fff' }} />
              <Legend wrapperStyle={{ fontSize: 13, color: '#a3a5ab' }} />
              <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#e5566f" />
              <Bar dataKey="free" name="Free" stackId="a" fill="#2c6b56" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="table compact" aria-label="Daily occupancy values">
          <thead><tr><th>Date</th><th className="r">Occupied</th><th className="r">Free</th></tr></thead>
          <tbody>
            {data.history.map((d) => (
              <tr key={d.date}><td>{d.date}</td><td className="r">{d.occupied}</td><td className="r">{d.free}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Stock by product</h2>
          <table className="table">
            <thead><tr><th>Product</th><th className="r">Pallets</th><th className="r">Quantity</th></tr></thead>
            <tbody>
              {data.by_product.map((p) => (
                <tr key={p.product_name}><td>{p.product_name}</td><td className="r">{p.pallets}</td><td className="r">{p.quantity}</td></tr>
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

      <section className="card chart-card">
        <h2>Pallets in stock</h2>
        <div className="scroll-x">
          <table className="table" data-testid="stored-pallets">
            <thead><tr><th>Location</th><th>Pallet</th><th>Barcode</th><th>Product</th><th className="r">Qty</th><th>Loaded</th></tr></thead>
            <tbody>
              {data.stored_pallets.map((p) => (
                <tr key={p.id}>
                  <td>{p.location}</td><td>{p.pallet_number}</td><td>{p.barcode}</td>
                  <td>{p.product_name}</td><td className="r">{p.quantity}</td><td>{formatTime(p.loaded_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
