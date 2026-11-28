import { useEffect, useRef } from 'react'
import { resetPrefs, setPref, usePrefs, type Prefs } from '../prefs'

const GROUPS: { key: keyof Prefs; label: string; options: [string, string][] }[] = [
  { key: 'theme', label: 'Theme', options: [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']] },
  { key: 'density', label: 'Density', options: [['comfortable', 'Comfortable'], ['compact', 'Compact']] },
  {
    key: 'cellLabel',
    label: 'Occupied cells show',
    options: [['pallet', 'Pallet number'], ['product', 'Product'], ['barcode', 'Barcode'], ['quantity', 'Quantity']],
  },
]

export default function DisplayMenu() {
  const prefs = usePrefs()
  const ref = useRef<HTMLDetailsElement>(null)

  // Close on Escape or a click outside, like any menu.
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current
      if (!el?.open) return
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node)) el.open = false
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', close)
    }
  }, [])

  return (
    <details className="display-menu" ref={ref}>
      <summary className="button">Display</summary>
      <div className="menu-panel" role="group" aria-label="Display settings">
        {GROUPS.map((g) => (
          <fieldset key={g.key}>
            <legend>{g.label}</legend>
            {g.options.map(([value, text]) => (
              <label key={value}>
                <input
                  type="radio"
                  name={`pref-${g.key}`}
                  value={value}
                  checked={prefs[g.key] === value}
                  onChange={() => setPref(g.key, value as never)}
                />
                {text}
              </label>
            ))}
          </fieldset>
        ))}
        <button type="button" className="link" onClick={resetPrefs}>Reset to defaults</button>
        <p className="muted small">Saved on this browser only.</p>
      </div>
    </details>
  )
}
