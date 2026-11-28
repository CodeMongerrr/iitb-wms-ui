// 18px outline icons, one set, drawn for this app.
const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true } as const

export const MapIcon = () => (
  <svg {...base}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>
)
export const ShuttleIcon = () => (
  <svg {...base}><rect x="4" y="7" width="16" height="9" /><circle cx="8" cy="18.5" r="1.5" /><circle cx="16" cy="18.5" r="1.5" /><path d="M8 7V4h8v3" /></svg>
)
export const ChartIcon = () => (
  <svg {...base}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
)
export const UsersIcon = () => (
  <svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.6 3.5 5.2" /></svg>
)
export const LogoutIcon = () => (
  <svg {...base}><path d="M14 4h6v16h-6M10 8l-4 4 4 4M6 12h10" /></svg>
)

/** The product mark: the 5x5 floor with A1 lit. */
export function FloorMark({ size = 28 }: { size?: number }) {
  const cells = []
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++) {
      const fill = r === 0 && c === 0 ? 'var(--accent)' : (r * 5 + c) % 3 === 0 ? 'var(--occupied)' : 'var(--free)'
      cells.push(<rect key={`${r}${c}`} x={c * 6} y={r * 6} width="5" height="5" fill={fill} />)
    }
  return (
    <svg width={size} height={size} viewBox="0 0 29 29" aria-hidden="true">
      {cells}
    </svg>
  )
}
