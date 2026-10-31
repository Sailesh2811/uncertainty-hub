import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { meissnerInside } from './supShared.js'

/**
 * Fig. - Perfect conductor against superconductor.
 *
 * A long cylinder seen end on, in a field across it. Field lines outside an
 * expelling cylinder are the streamlines of flow round a cylinder,
 * y(1 − R²/r²) = c, which is exact for a perfect diamagnet in a transverse
 * field. A perfect conductor keeps whatever field it held when it lost its
 * resistance; a superconductor expels the field whichever order you choose.
 */

const W = 260
const H = 150
const R = 30
const CX = W / 2
const CY = H / 2
const OFFSETS = [6, 18, 30, 44, 60]

/** y ≥ 0 on the streamline c at horizontal position x, by bisection. */
function streamY(x, c) {
  let lo = Math.abs(x) < R ? Math.sqrt(R * R - x * x) : 0
  let hi = c + R
  const g = (y) => y * (1 - (R * R) / (x * x + y * y))
  for (let i = 0; i < 50; i += 1) {
    const mid = (lo + hi) / 2
    if (g(mid) < c) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function line(c, sign, bend) {
  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const x = -CX + (W * i) / 80
    const y = bend ? streamY(x, c) : c
    d += `${i ? 'L' : 'M'}${(CX + x).toFixed(1)} ${(CY - sign * y).toFixed(1)}`
  }
  return d
}

export default function SupMeissner() {
  const [kind, setKind] = useState('sc')
  const [order, setOrder] = useState('field-first')
  const inside = meissnerInside(kind, order)
  const bend = inside === 'zero'
  const lines = [[0, 1], ...OFFSETS.flatMap((c) => [[c, 1], [c, -1]])]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={[{ value: 'pc', label: 'Perfect conductor' }, { value: 'sc', label: 'Superconductor' }]} value={kind} onChange={setKind} />
        <Chips label="Order" options={[{ value: 'cool-first', label: 'Cool, then apply field' }, { value: 'field-first', label: 'Apply field, then cool' }]} value={order} onChange={setOrder} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`${kind === 'sc' ? 'Superconductor' : 'Perfect conductor'}, ${order === 'cool-first' ? 'cooled first' : 'field applied first'}: the field inside is ${inside === 'zero' ? 'zero' : 'the applied field'}.`}>
        {lines.map(([c, sgn]) => (
          <path key={`${c}${sgn}`} d={bend && c === 0 ? `M0 ${CY}L${CX - R} ${CY}M${CX + R} ${CY}L${W} ${CY}` : line(c, sgn, bend)}
            fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.1" />
        ))}
        <circle cx={CX} cy={CY} r={R} fill="var(--surface-soft)" fillOpacity={bend ? 1 : 0.55} stroke="var(--text-secondary)" strokeWidth="1.2" />
        <text x={CX} y={CY + 3} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{bend ? 'B = 0' : 'B kept'}</text>
        <text x={6} y={10} fontSize="8" fill="var(--text-muted)">applied field, left to right</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Field inside: <b>{inside === 'zero' ? 'zero' : 'the applied field'}</b></span>
      </p>
    </div>
  )
}
