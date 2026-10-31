import { useState } from 'react'
import { MATERIALS, lambdaAt, fieldInside } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The field dies off inside.
 *
 * B(x)/B0 = exp(−x/λ) against depth x below the surface, with
 * λ(T) = λ(0)/√(1 − t⁴). The marker reads the field 50 nm in.
 */

const W = 260
const H = 170
const XMAX = 150
const TS = [[0, 'T = 0'], [0.5, 'T = Tc/2'], [0.9, 'T = 0.9 Tc']]

export default function SupLondon() {
  const [mat, setMat] = useState('Nb')
  const [t, setT] = useState(0)
  const lambda = lambdaAt(MATERIALS[mat].lambda, t)
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: 0, x1: XMAX, y0: 0, y1: 1 })
  const at50 = fieldInside(50, lambda)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={Object.keys(MATERIALS).map((k) => ({ value: k, label: MATERIALS[k].name }))} value={mat} onChange={setMat} />
        <Chips label="Temperature" options={TS.map(([v, l]) => ({ value: v, label: l }))} value={t} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Field against depth in ${MATERIALS[mat].name}: penetration depth ${num(lambda, 1)} nanometres, ${num(at50, 3)} of the field left at 50 nanometres.`}>
        <Axes s={s} xTicks={[0, 50, 100, 150]} yTicks={[0, 0.5, 1]} xLabel="depth x (nm)" yLabel="B/B0" />
        <path d={path((x) => fieldInside(x, lambda), 0, XMAX, s.sx, s.sy, 150)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <line x1={s.sx(50)} y1={s.bottom} x2={s.sx(50)} y2={s.sy(at50)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <circle cx={s.sx(50)} cy={s.sy(at50)} r="2.8" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>λ: <b>{num(lambda, 1)}</b> nm</span>
        <span>B/B0 at 50 nm: <b>{num(at50, 3)}</b></span>
      </p>
    </div>
  )
}
