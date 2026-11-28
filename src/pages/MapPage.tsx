import { useState } from 'react'
import { api, ApiError } from '../api'
import { useAuth } from '../auth'
import { can } from '../permissions'
import LoadDialog from '../components/LoadDialog'
import { formatTime } from '../format'
import type { Location, Pallet, Warehouse } from '../types'
import { usePolling } from '../usePolling'

type Flash = { kind: 'success' | 'error'; text: string } | null

function cellState(location: Location) {
  if (location.kind === 'transfer') return { className: 'cell transfer', label: 'Transfer' }
  return location.pallet ? { className: 'cell occupied', label: 'Occupied' } : { className: 'cell free', label: 'Free' }
}

export default function MapPage() {
  const { user } = useAuth()
  const { data, error, refresh } = usePolling(() => api<Warehouse>('/api/warehouse/'))
  const [selected, setSelected] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [flash, setFlash] = useState<Flash>(null)
  const [busy, setBusy] = useState(false)
  const operator = can.operateStock(user?.role)

  if (!data) return error ? <p className="notice error" role="alert">{error}</p> : <p className="loading">Loading map…</p>

  const byCode = new Map(data.locations.map((l) => [l.code, l]))
  const current = selected ? byCode.get(selected) : undefined
  const freeLocations = data.locations.filter((l) => l.kind === 'storage' && !l.pallet).map((l) => l.code)

  async function unload(location: string) {
    if (!window.confirm(`Unload the pallet at ${location}? It returns to A1 and leaves stock.`)) return
    setBusy(true)
    try {
      const pallet = await api<Pallet>(`/api/locations/${location}/unload/`, { method: 'POST' })
      setFlash({ kind: 'success', text: `Unloaded ${pallet.pallet_number} from ${location} to A1. It has left stock.` })
    } catch (err) {
      setFlash({ kind: 'error', text: `Unload failed. ${err instanceof ApiError ? err.message : 'unknown error'}` })
    } finally {
      setBusy(false)
      refresh()
    }
  }

  return (
    <div className="map-page">
      <div className="title-row">
        <div>
          <h1>Warehouse floor</h1>
          <p className="sub" data-testid="map-counts">
            {data.counts.occupied} occupied · {data.counts.free} free of {data.counts.capacity}
          </p>
        </div>
        {operator && (
          <div className="actions">
            <button className="primary" onClick={() => setLoadOpen(true)} disabled={freeLocations.length === 0}>
              Load pallet
            </button>
          </div>
        )}
      </div>

      {flash && (
        <p className={`notice ${flash.kind}`} role={flash.kind === 'error' ? 'alert' : 'status'}>
          {flash.text} <button className="link" onClick={() => setFlash(null)} aria-label="Dismiss">×</button>
        </p>
      )}
      {error && <p className="notice error" role="alert">Live updates paused. {error}</p>}

      <div className="map-layout">
        <div>
        <ul className="legend" aria-label="Legend">
          <li><span className="swatch free" /> Free storage</li>
          <li><span className="swatch occupied" /> Occupied storage</li>
          <li><span className="swatch transfer" /> A1 transfer point</li>
        </ul>
        <div className="floor" aria-label="Warehouse floor">
          <div className="axis" />
          {data.columns.map((c) => <div key={c} className="axis">{c}</div>)}
          {data.rows.map((r) => (
            <div key={r} style={{ display: 'contents' }}>
              <div className="axis">{r}</div>
              {data.columns.map((c) => {
                const location = byCode.get(`${c}${r}`)!
                const state = cellState(location)
                return (
                  <button
                    key={location.code}
                    data-testid={`cell-${location.code}`}
                    data-state={state.label.toLowerCase()}
                    className={`${state.className}${selected === location.code ? ' selected' : ''}`}
                    aria-pressed={selected === location.code}
                    aria-label={`${location.code} ${state.label}${location.pallet ? `, pallet ${location.pallet.pallet_number}` : ''}`}
                    onClick={() => {
                      setSelected(location.code)
                      // On phones the details panel sits below the grid; bring it into view.
                      if (window.matchMedia('(max-width: 800px)').matches) {
                        document.querySelector('[data-testid="details"]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      }
                    }}
                  >
                    <span className="code">{location.code}</span>
                    <span className="state">{state.label}</span>
                    {location.pallet && <span className="pallet-no">{location.pallet.pallet_number}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        </div>

        <aside className="side">
          <section className="card details" aria-live="polite" data-testid="details">
            {!current && <p className="muted">Select a location to see its details.</p>}
            {current?.kind === 'transfer' && (
              <>
                <h2>A1 · Transfer point</h2>
                <p className="muted">Pallets enter and leave here. It never holds stock.</p>
              </>
            )}
            {current?.kind === 'storage' && !current.pallet && (
              <>
                <h2>{current.code} · Free</h2>
                {operator && (
                  <button className="primary" onClick={() => setLoadOpen(true)}>Load into {current.code}</button>
                )}
              </>
            )}
            {current?.pallet && (
              <>
                <h2>{current.code} · Occupied</h2>
                <dl>
                  <dt>Pallet</dt><dd data-testid="detail-pallet">{current.pallet.pallet_number}</dd>
                  <dt>Barcode</dt><dd>{current.pallet.barcode}</dd>
                  <dt>Product</dt><dd>{current.pallet.product_name}</dd>
                  <dt>Quantity</dt><dd>{current.pallet.quantity}</dd>
                  <dt>Loaded</dt><dd>{formatTime(current.pallet.loaded_at)}</dd>
                  <dt>Loaded by</dt><dd>{current.pallet.loaded_by ?? 'n/a'}</dd>
                </dl>
                {operator && (
                  <button className="danger" onClick={() => unload(current.code)} disabled={busy}>
                    {busy ? 'Unloading…' : `Unload ${current.code}`}
                  </button>
                )}
              </>
            )}
          </section>
        </aside>
      </div>

      {operator && (
        <LoadDialog
          open={loadOpen}
          freeLocations={freeLocations}
          initialLocation={current?.kind === 'storage' && !current.pallet ? current.code : ''}
          onClose={() => setLoadOpen(false)}
          onLoaded={(pallet) => {
            setLoadOpen(false)
            setSelected(pallet.location)
            setFlash({ kind: 'success', text: `Loaded ${pallet.pallet_number} into ${pallet.location}.` })
            refresh()
          }}
        />
      )}
    </div>
  )
}
