import { useMemo, useState } from 'react'
import { startNeighbours, jText } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - one 2-isogeny out of E0: y² = x³ + x over F_(431²), j = 1728.
 * E0 has three points of order 2, the roots of x³ + x: x = 0, i and −i.
 * Choose one as the kernel and Vélu's formulas give the target curve
 * y² = x³ + A′x + B′ and its j. The kernel x = 0 lands back on j = 1728 (a
 * loop); x = ±i both land on j = 19.
 */

const W = 300
const H = 120

export default function IsVelu() {
  const rows = useMemo(() => startNeighbours(), [])
  const [pick, setPick] = useState(1)
  const r = rows[pick]
  const coef = (z) => jText(z)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Kernel point" value={pick} onChange={setPick}
          options={rows.map((x, i) => ({ value: i, label: x.label }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`The 2-isogeny with kernel at ${r.label} maps the curve with j 1728 to a curve with j ${jText(r.j)}.`}>
        <defs>
          <marker id="is-velu-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--signal)" />
          </marker>
        </defs>
        <rect x="8" y="30" width="96" height="56" rx="6" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="56" y="52" fontSize="10" textAnchor="middle" fill="var(--text-primary)">E0: y² = x³ + x</text>
        <text x="56" y="70" fontSize="10" textAnchor="middle" fill="var(--text-secondary)">j = 1728 (4)</text>
        <rect x="196" y="30" width="96" height="56" rx="6" fill="var(--surface-soft)" stroke="var(--signal)" />
        <text x="244" y="52" fontSize="9" textAnchor="middle" fill="var(--text-primary)">A′ = {coef(r.A)}, B′ = {coef(r.B)}</text>
        <text x="244" y="70" fontSize="10" textAnchor="middle" fill="var(--signal)">j = {jText(r.j)}</text>
        <line x1="106" y1="58" x2="192" y2="58" stroke="var(--signal)" strokeWidth="1.6" markerEnd="url(#is-velu-arrow)" />
        <text x="150" y="50" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">kernel {r.label}</text>
        <text x="150" y="104" fontSize="9" textAnchor="middle" fill="var(--text-muted)">Vélu: A′ = A − 5v, B′ = B − 7w</text>
      </svg>
      <p className="fig-dm-readout">
        {rows.map((x) => (
          <span key={x.label}>{x.label}: <b>j = {jText(x.j)}</b></span>
        ))}
      </p>
      <SettledReadout text={`Kernel ${r.label}: the target curve has j ${jText(r.j)}.`} />
    </div>
  )
}
