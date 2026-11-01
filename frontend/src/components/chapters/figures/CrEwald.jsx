import { useState } from 'react'
import { ewald2D, laueAngle10, CU_KALPHA } from '../../../lib/solid/crystal.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'
import { fix } from './crShared.js'

/**
 * Fig. - the Ewald construction for a square lattice of spacing a = 3 Å
 * and copper Kα X-rays. Dots are reciprocal lattice points G. The incident
 * wavevector k ends at the origin, and the circle of radius |k| is centred
 * at its tail. A reflection happens only when another point G lies on the
 * circle: then k + G has the same length as k.
 */

const A = 3
const W = 220
const R = 7.4
const k0 = (W / 2 - 10) / R
const sx = (x) => W / 2 + x * k0
const sy = (y) => W / 2 - y * k0

export default function CrEwald() {
  const [phi, setPhi] = useState(100)
  const e = ewald2D(A, CU_KALPHA, phi, { range: 3, tol: 0.005 })
  const p10 = e.points.find((p) => p.h === 1 && p.l === 0)
  const target = laueAngle10(A, CU_KALPHA)

  return (
    <div className="fig-dm-panel">
      <OsSlider label="Incidence angle" value={phi} min={90} max={180} step={0.01} onChange={setPhi}
        aria="Angle of the incident beam" show={(v) => `${fix(v, 2)}°`} />
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(15)} role="img"
        aria-label={`Incidence ${fix(phi, 2)} degrees. ${e.hits.length ? `Reflection from (${e.hits[0].h}, ${e.hits[0].l}).` : 'No reciprocal point on the circle.'}`}>
        <rect x="0" y="0" width={W} height={W} fill="var(--surface-soft)" stroke="var(--border)" />
        <circle cx={sx(e.centre[0])} cy={sy(e.centre[1])} r={e.kmag * k0} fill="none" stroke="var(--ch-accent)" strokeWidth="1.2" />
        {e.points.map((p) => (
          <circle key={`${p.h},${p.l}`} cx={sx(p.G[0])} cy={sy(p.G[1])} r={p.hit ? 4.5 : 2.4}
            fill={p.hit ? 'var(--signal)' : 'var(--text-primary)'} />
        ))}
        <line x1={sx(e.centre[0])} y1={sy(e.centre[1])} x2={sx(0)} y2={sy(0)} stroke="var(--ch-accent)" strokeWidth="1.8" />
        <text x={sx(e.centre[0] / 2) + 4} y={sy(e.centre[1] / 2) - 4} fontSize="9" fill="var(--ch-accent)">k</text>
        {e.hits.map((h) => (
          <line key={`o${h.h},${h.l}`} x1={sx(e.centre[0])} y1={sy(e.centre[1])} x2={sx(h.G[0])} y2={sy(h.G[1])} stroke="var(--signal)" strokeWidth="1.8" />
        ))}
        <text x="6" y={W - 6} fontSize="8" fill="var(--text-muted)">reciprocal points, spacing 2π/a</text>
      </svg>
      <p className="fig-dm-readout">
        <span>|k| = 2π/λ: <b>{fix(e.kmag, 3)} Å⁻¹</b></span>
        <span>Spacing 2π/a: <b>{fix(e.b, 3)} Å⁻¹</b></span>
        <span>Miss of the (1, 0) point: <b>{fix(100 * p10.miss, 2)}%</b></span>
        <span>Reflection: <b>{e.hits.length ? e.hits.map((h) => `(${h.h}, ${h.l})`).join(', ') : 'none'}</b></span>
      </p>
      <p className="fig-dm-readout"><span>(1, 0) meets the circle at <b>{fix(target, 2)}°</b></span></p>
      <SettledReadout text={`Incidence ${fix(phi, 2)} degrees: ${e.hits.length ? 'reflection' : 'no reflection'}.`} />
    </div>
  )
}
