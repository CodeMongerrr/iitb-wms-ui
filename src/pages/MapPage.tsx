import { useEffect, useState, type KeyboardEvent } from 'react'
import { api, ApiError } from '../api'
import { useAuth } from '../auth'
import { can } from '../permissions'
import LoadDialog from '../components/LoadDialog'
import { formatTime } from '../format'
import type { Location, Pallet, Warehouse } from '../types'
import { usePolling } from '../usePolling'
import { usePrefs, type Prefs } from '../prefs'

type Flash = { kind: 'success' | 'error'; text: string } | null

function cellText(pallet: Pallet, label: Prefs['cellLabel']) {
  if (label === 'product') return pallet.product_name
  if (label === 'barcode') return pallet.barcode
  if (label === 'quantity') return `Qty ${pallet.quantity}`
  return pallet.pallet_number
}

function matches(pallet: Pallet | null | undefined, query: string) {
  if (!pallet || !query) return false
  const q = query.toLowerCase()
  return [pallet.pallet_number, pallet.barcode, pallet.product_name].some((v) => v.toLowerCase().includes(q))
}

/** Arrow keys move focus across the 5x5 grid, the way a spreadsheet does. */
function moveFocus(e: KeyboardEvent<HTMLDivElement>, columns: string[], rows: string[]) {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  const code = (e.target as HTMLElement).dataset.testid?.replace('cell-', '')
  if (!step || !code) return
  e.preventDefault()
  const c = Math.min(Math.max(columns.indexOf(code[0]) + step[0], 0), columns.length - 1)
  const r = Math.min(Math.max(rows.indexOf(code.slice(1)) + step[1], 0), rows.length - 1)
  document.querySelector<HTMLElement>(`[data-testid="cell-${columns[c]}${rows[r]}"]`)?.focus()
}

function cellState(location: Location) {
  if (location.kind === 'transfer') return { className: 'cell transfer', label: 'Transfer' }
  return location.pallet ? { className: 'cell occupied', label: 'Occupied' } : { className: 'cell free', label: 'Free' }
}

export default function MapPage() {
  const { user } = useAuth()
  const { cellLabel } = usePrefs()
  const { data, error, refresh, updatedAt } = usePolling(() => api<Warehouse>('/api/warehouse/'))
  const [selected, setSelected] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [flash, setFlash] = useState<Flash>(null)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  // Success messages clear themselves; errors stay until dismissed so they are not missed.
  useEffect(() => {
    if (flash?.kind !== 'success') return
    const t = window.setTimeout(() => setFlash(null), 6000)
    return () => window.clearTimeout(t)
  }, [flash])
  const operator = can.operateStock(user?.role)

  if (!data) return error ? <p className="notice error" role="alert">{error}</p> : <p className="loading">Loading map…</p>

  const byCode = new Map(data.locations.map((l) => [l.code, l]))
  const current = selected ? byCode.get(selected) : undefined
  const freeLocations = data.locations.filter((l) => l.kind === 'storage' && !l.pallet).map((l) => l.code)
  const search = query.trim()
  const hits = search ? data.locations.filter((l) => matches(l.pallet, search)).length : 0

  async function unload(location: string) {
    setConfirming(null)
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
        <div className="map-tools">
          <label className="search">
            <span className="sr-only">Find a pallet</span>
            <input
              type="search"
              placeholder="Find pallet, barcode or product"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span className={`live${error ? ' paused' : ''}`} data-testid="live">
            {error ? 'Paused' : 'Live'}{updatedAt && ` · updated ${updatedAt.toLocaleTimeString()}`}
          </span>
          {search && <span className="muted" role="status" data-testid="search-count">{hits} {hits === 1 ? 'match' : 'matches'}</span>}
        </div>
        <ul className="legend" aria-label="Legend">
          <li><span className="swatch free" /> Free storage</li>
          <li><span className="swatch occupied" /> Occupied storage</li>
          <li><span className="swatch transfer" /> A1 transfer point</li>
        </ul>
        <div
          className={`floor${search ? ' searching' : ''}`}
          aria-label="Warehouse floor"
          onKeyDown={(e) => moveFocus(e, data.columns, data.rows)}
        >
          <div className="axis" />
          {data.columns.map((c) => <div key={c} className="axis">{c}</div>)}
          {data.rows.map((r) => (
            <div key={r} style={{ display: 'contents' }}>
              <div className="axis">{r}</div>
              {data.columns.map((c) => {
                const location = byCode.get(`${c}${r}`)!
                const state = cellState(location)
                const hit = matches(location.pallet, search)
                return (
                  <button
                    key={location.code}
                    data-testid={`cell-${location.code}`}
                    data-state={state.label.toLowerCase()}
                    className={`${state.className}${selected === location.code ? ' selected' : ''}${hit ? ' match' : ''}`}
                    aria-pressed={selected === location.code}
                    aria-label={`${location.code} ${state.label}${location.pallet ? `, pallet ${location.pallet.pallet_number}` : ''}`}
                    onClick={() => {
                      setSelected(location.code)
                      setConfirming(null)
                      // On phones the details panel sits below the grid; bring it into view.
                      if (window.matchMedia('(max-width: 800px)').matches) {
                        document.querySelector('[data-testid="details"]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      }
                    }}
                  >
                    <span className="code">{location.code}</span>
                    <span className="state">{state.label}</span>
                    {location.pallet && <span className="pallet-no">{cellText(location.pallet, cellLabel)}</span>}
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
                {operator && confirming !== current.code && (
                  <button className="danger" onClick={() => setConfirming(current.code)} disabled={busy}>
                    {busy ? 'Unloading…' : `Unload ${current.code}`}
                  </button>
                )}
                {operator && confirming === current.code && (
                  <div role="group" aria-label="Confirm unload">
                    <p className="confirm-text">Send {current.pallet.pallet_number} back to A1? It leaves stock.</p>
                    <div className="confirm-row">
                      <button onClick={() => setConfirming(null)}>Cancel</button>
                      <button className="danger" onClick={() => unload(current.code)}>Confirm unload</button>
                    </div>
                  </div>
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
