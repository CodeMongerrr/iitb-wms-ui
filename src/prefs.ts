import { useSyncExternalStore } from 'react'

// Console display preferences. Kept in localStorage on this browser only: they change how the
// screen looks, never what the API allows, so a viewer can set them freely.
export type Prefs = {
  theme: 'dark' | 'light' | 'system'
  density: 'comfortable' | 'compact'
  cellLabel: 'pallet' | 'product' | 'barcode' | 'quantity'
}

const KEY = 'wms_prefs'
export const DEFAULT_PREFS: Prefs = { theme: 'dark', density: 'comfortable', cellLabel: 'pallet' }
const ALLOWED: { [K in keyof Prefs]: readonly Prefs[K][] } = {
  theme: ['dark', 'light', 'system'],
  density: ['comfortable', 'compact'],
  cellLabel: ['pallet', 'product', 'barcode', 'quantity'],
}

function read(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<keyof Prefs, unknown>>
    const out = { ...DEFAULT_PREFS }
    // Ignore anything that is not a known value, so a hand-edited or old entry cannot break the page.
    for (const k of Object.keys(ALLOWED) as (keyof Prefs)[]) {
      if ((ALLOWED[k] as readonly unknown[]).includes(saved[k])) (out as Record<string, unknown>)[k] = saved[k]
    }
    return out
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

let current = read()
const listeners = new Set<() => void>()

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  current = { ...current, [key]: value }
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* private mode: keep it for this tab */ }
  listeners.forEach((l) => l())
}

export function resetPrefs() {
  current = { ...DEFAULT_PREFS }
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const usePrefs = () => useSyncExternalStore(subscribe, () => current)

/** Resolves "system" to what the OS asks for. */
export function useResolvedTheme(): 'dark' | 'light' {
  const { theme } = usePrefs()
  const prefersLight = useSyncExternalStore(
    (l) => {
      const mq = window.matchMedia('(prefers-color-scheme: light)')
      mq.addEventListener('change', l)
      return () => mq.removeEventListener('change', l)
    },
    () => window.matchMedia('(prefers-color-scheme: light)').matches,
  )
  return theme === 'system' ? (prefersLight ? 'light' : 'dark') : theme
}
