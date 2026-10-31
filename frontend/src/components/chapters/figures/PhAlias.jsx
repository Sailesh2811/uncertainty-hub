import { useState } from 'react'
import { displacement, foldToZone } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - aliasing: k and k + 2π/a move the atoms the same way.
 *
 * The smooth curve cos(kx) is drawn through every point of space, but only
 * the atom positions x = 0, 1, 2, ... (in units of a) carry any meaning. The
 * long wave k = 0.5π/a and the short wave k = 2.5π/a pass through exactly
 * the same atom displacements, so they are one mode.
 */

const W = 300
const H = 140
const OPTIONS = [
  { value: 0.5, label: 'k = 0.5π/a' },
  { value: 2.5, label: 'k = 2.5π/a' },
  { value: -1.5, label: 'k = −1.5π/a' },
]

export default function PhAlias() {
  const [kk, setKk] = useState(2.5)
  const k = kk * Math.PI
  const s = scales({ W, H, x0: 0, x1: 8, y0: -1.3, y1: 1.3 })
  const ns = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  const folded = foldToZone(k) / Math.PI

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Wavevector" options={OPTIONS} value={kk} onChange={setKk} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`The wave with k = ${num(kk, 1)} pi over a, and the wave with k = 0.5 pi over a, pass through the same atom displacements.`}>
        <Axes s={s} xTicks={[0, 2, 4, 6, 8]} yTicks={[-1, 0, 1]} xLabel="position (a)" yLabel="displacement" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} y0Line={0} />
        <path d={curve((x) => Math.cos(0.5 * Math.PI * x), 0, 8, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {kk !== 0.5 && (
          <path d={curve((x) => Math.cos(k * x), 0, 8, s.sx, s.sy, 400)} fill="none" stroke="var(--text-secondary)" strokeWidth="1" strokeDasharray="3 2" />
        )}
        {ns.map((n) => (
          <circle key={n} cx={s.sx(n)} cy={s.sy(displacement(n, k))} r="4" fill="var(--signal)" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Folded into the zone: <b>{num(folded, 1)}π/a</b></span>
        <span>Largest difference at the atoms: <b>{num(Math.max(...ns.map((n) => Math.abs(displacement(n, k) - displacement(n, 0.5 * Math.PI)))), 3)}</b></span>
      </p>
    </div>
  )
}
