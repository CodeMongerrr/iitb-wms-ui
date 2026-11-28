import { useEffect, useRef, useState } from 'react'

// The landing page's live floor: a 5x5 store where one shuttle carries pallets between the A1 dock
// and the slots, on its own or wherever the visitor taps. Pure front end, no API calls.

const COLS = 'ABCDE'
const CODES = Array.from({ length: 25 }, (_, i) => `${COLS[i % 5]}${Math.floor(i / 5) + 1}`)
const STORAGE = CODES.filter((c) => c !== 'A1')
const START = ['B1', 'C1', 'E1', 'B2', 'C2', 'E2', 'A3', 'C3', 'D3', 'E3', 'A4', 'E5']
const pos = (code: string) => ({ col: COLS.indexOf(code[0]), row: Number(code[1]) - 1 })

type Shuttle = { col: number; row: number; carrying: boolean }

export default function FloorMotion({ className = '' }: { className?: string }) {
  const [occupied, setOccupied] = useState(() => new Set(START))
  const [shuttle, setShuttle] = useState<Shuttle>({ col: 0, row: 0, carrying: false })
  const [status, setStatus] = useState('SH-01 waiting at A1')
  const queue = useRef<string[]>([])
  const occupiedRef = useRef(occupied)
  const rootRef = useRef<HTMLDivElement>(null)
  occupiedRef.current = occupied

  useEffect(() => {
    let alive = true
    let onScreen = true
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const leg = reduced ? 60 : 520 // must match the CSS transition on .fm-shuttle
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const waitUntilWatched = async () => {
      while (alive && (!onScreen || document.hidden)) await sleep(400)
    }
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting))
    if (rootRef.current) io.observe(rootRef.current)

    async function travel(code: string, carrying: boolean) {
      const to = pos(code)
      setShuttle((s) => ({ ...s, col: to.col, carrying })) // along the row first
      await sleep(leg)
      setShuttle((s) => ({ ...s, row: to.row, carrying }))
      await sleep(leg)
    }

    function pickAuto() {
      const filled = occupiedRef.current
      const free = STORAGE.filter((c) => !filled.has(c))
      const load = filled.size < 9 || (filled.size <= 16 && Math.random() < 0.55)
      const pool = load ? free : [...filled]
      return pool[Math.floor(Math.random() * pool.length)]
    }

    async function run() {
      await sleep(reduced ? 1200 : 900)
      while (alive) {
        await waitUntilWatched()
        const target = queue.current.shift() ?? pickAuto()
        if (!alive || !target) break
        if (occupiedRef.current.has(target)) {
          setStatus(`SH-01 fetching the pallet at ${target}`)
          await travel(target, false)
          setOccupied((o) => { const n = new Set(o); n.delete(target); return n })
          setStatus(`SH-01 returning ${target}'s pallet to A1`)
          await travel('A1', true)
          setShuttle((s) => ({ ...s, carrying: false }))
          setStatus('Pallet left stock at A1')
        } else {
          setShuttle((s) => ({ ...s, carrying: true }))
          setStatus(`SH-01 carrying a new pallet from A1 to ${target}`)
          await travel(target, true)
          setOccupied((o) => new Set(o).add(target))
          setShuttle((s) => ({ ...s, carrying: false }))
          setStatus(`Stored at ${target}, SH-01 heading back`)
          await travel('A1', false)
        }
        await sleep(queue.current.length ? 150 : reduced ? 2400 : 900)
      }
    }
    run()
    return () => {
      alive = false
      io.disconnect()
    }
  }, [])

  const send = (code: string) => {
    if (code === 'A1' || queue.current.includes(code)) return
    queue.current.push(code)
    setStatus(`${code} queued for SH-01`)
  }

  return (
    <div className={`fm ${className}`} ref={rootRef} data-ui>
      <div className="fm-floor">
        {CODES.map((code) => {
          const kind = code === 'A1' ? 'dock' : occupied.has(code) ? 'occupied' : 'free'
          const word = kind === 'dock' ? 'A1 dock' : kind === 'occupied' ? 'Occupied' : 'Free'
          return (
            <button
              key={code}
              type="button"
              className={`fm-cell ${kind}${queue.current.includes(code) ? ' queued' : ''}`}
              onClick={() => send(code)}
              aria-label={kind === 'dock' ? 'A1, the transfer dock' : `${code} ${word}. Send the shuttle to ${kind === 'free' ? 'load' : 'unload'} it`}
            >
              <span className="fm-code">{code}</span>
              <span className="fm-word">{word}</span>
            </button>
          )
        })}
        <div
          className={`fm-shuttle${shuttle.carrying ? ' carrying' : ''}`}
          style={{ transform: `translate(calc(${shuttle.col} * (100% + var(--fm-gap))), calc(${shuttle.row} * (100% + var(--fm-gap))))` }}
          aria-hidden="true"
        >
          <span className="fm-pallet" />
        </div>
      </div>
      <p className="fm-status" aria-live="off">
        <span className="num">{occupied.size}</span> occupied · <span className="num">{24 - occupied.size}</span> free · {status}
      </p>
    </div>
  )
}
