import { useState } from 'react'
import { MATERIALS, kappa, glType, orderParameter, fieldInside, KAPPA_SPLIT } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Two lengths at a boundary.
 *
 * A normal region (x < 0) meets a superconductor (x > 0). The order
 * parameter rises as tanh(x/√2 ξ); the field falls as exp(−x/λ). Depth is in
 * units of the longer of the two lengths, so both show. κ = λ/ξ against
 * 1/√2 decides type I or type II.
 */

const W = 260
const H = 170

export default function SupTypes() {
  const [mat, setMat] = useState('Nb')
  const m = MATERIALS[mat]
  const L = Math.max(m.lambda, m.xi)
  const k = kappa(m)
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: -1, x1: 4, y0: 0, y1: 1.1 })
  const psi = (u) => (u < 0 ? 0 : orderParameter(u * L, m.xi))
  const B = (u) => (u < 0 ? 1 : fieldInside(u * L, m.lambda))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={Object.keys(MATERIALS).map((key) => ({ value: key, label: MATERIALS[key].name }))} value={mat} onChange={setMat} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`${m.name}: kappa ${num(k, 3)}, ${glType(k)}.`}>
        <rect x={s.sx(-1)} y={s.top} width={s.sx(0) - s.sx(-1)} height={s.bottom - s.top} fill="var(--text-muted)" fillOpacity="0.1" />
        <Axes s={s} xTicks={[-1, 0, 1, 2, 3, 4]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} yTicks={[0, 0.5, 1]} xLabel={`x in units of ${L} nm`} />
        <path d={path(psi, -1, 4, s.sx, s.sy, 250)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={path(B, -1, 4, s.sx, s.sy, 250)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.4" strokeDasharray="4 3" />
        <text x={s.sx(-0.95)} y={s.top + 8} fontSize="8" fill="var(--text-muted)">normal</text>
        <text x={s.sx(2.6)} y={s.top + 30} fontSize="8" fill="var(--ch-accent, var(--accent))">|ψ|, solid</text>
        <text x={s.sx(2.6)} y={s.top + 40} fontSize="8" fill="var(--text-secondary)">B, dashed</text>
      </svg>
      <p className="fig-dm-readout">
        <span>λ: <b>{m.lambda}</b> nm</span>
        <span>ξ: <b>{m.xi}</b> nm</span>
        <span>κ: <b>{num(k, 3)}</b> against {num(KAPPA_SPLIT, 3)}</span>
        <span><b>{glType(k)}</b></span>
      </p>
    </div>
  )
}
