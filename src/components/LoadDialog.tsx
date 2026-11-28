import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import type { Pallet } from '../types'

interface Props {
  open: boolean
  freeLocations: string[]
  initialLocation: string
  onClose: () => void
  onLoaded: (pallet: Pallet) => void
}

/** Load = palletize at A1, then the shuttle moves it to the chosen location. */
export default function LoadDialog({ open, freeLocations, initialLocation, onClose, onLoaded }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setError(null)
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    setBusy(true)
    setError(null)
    try {
      const pallet = await api<Pallet>('/api/pallets/load/', {
        method: 'POST',
        body: {
          pallet_number: form.get('pallet_number'),
          barcode: form.get('barcode'),
          product_name: form.get('product_name'),
          quantity: Number(form.get('quantity')),
          location: form.get('location'),
        },
      })
      formEl.reset()
      onLoaded(pallet)
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'Load failed'))
    } finally {
      setBusy(false)
    }
  }

  const fieldError = (name: string) =>
    error?.fields[name] ? <span className="field-error">{error.fields[name]}</span> : null

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="load-title" className="dialog">
      <form onSubmit={onSubmit}>
        <h2 id="load-title">Load pallet</h2>
        <p className="muted">The pallet is built at A1 and the shuttle moves it to the destination.</p>
        <label>
          Pallet number
          <input name="pallet_number" required maxLength={40} pattern="[A-Za-z0-9\-]+" title="Letters, digits and hyphens" />
          {fieldError('pallet_number')}
        </label>
        <label>
          Barcode
          <input name="barcode" required minLength={4} maxLength={64} pattern="[A-Za-z0-9\-]+" title="Letters, digits and hyphens" />
          {fieldError('barcode')}
        </label>
        <label>
          Item / product name
          <input name="product_name" required maxLength={120} />
          {fieldError('product_name')}
        </label>
        <label>
          Quantity
          <input name="quantity" type="number" required min={1} max={100000} step={1} inputMode="numeric" />
          {fieldError('quantity')}
        </label>
        <label>
          Destination
          <select name="location" required defaultValue={initialLocation} key={initialLocation + freeLocations.length}>
            <option value="" disabled>Choose a free location</option>
            {freeLocations.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
          {fieldError('location')}
        </label>
        {error && <p className="notice error" role="alert">Load failed. {error.message}</p>}
        <div className="actions">
          <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="primary" disabled={busy || freeLocations.length === 0}>
            {busy ? 'Loading…' : 'Load'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
