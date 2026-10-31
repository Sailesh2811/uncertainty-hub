import { useState } from 'react'
import { babai, decodeSweep, DECODE_POINT, lambda1 } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import LwPlane from './LwPlane.jsx'
import { BASES, BASIS_OPTIONS, plane, num } from './lwShared.js'

/**
 * Fig. - learning with errors in miniature: decoding a noisy point.
 *
 * The lattice point P = (8, 11) is moved by an error of length r in 36
 * directions. A filled dot means Babai rounding with the chosen basis brings
 * that point back to P; a hollow dot means it does not. The dashed circle has
 * radius λ₁/2, inside which the closest lattice point is always P.
 */

const p = plane()
const ANGLES = 36

export default function LwDecode() {
  const [which, setWhich] = useState('good')
  const [r, setR] = useState(2)
  const B = BASES[which]
  const sweep = decodeSweep(B, DECODE_POINT, r, ANGLES)
  const half = lambda1(B) / 2
  const pts = Array.from({ length: ANGLES }, (_, i) => {
    const th = (2 * Math.PI * (i + 0.5)) / ANGLES
    const t = [DECODE_POINT[0] + r * Math.cos(th), DECODE_POINT[1] + r * Math.sin(th)]
    const b = babai(B, t).p
    return { t, ok: b[0] === DECODE_POINT[0] && b[1] === DECODE_POINT[1] }
  })
  const unit = p.sx(1) - p.sx(0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Basis" options={BASIS_OPTIONS} value={which} onChange={setWhich} />
        <OsSlider label="Error length r" value={r} min={0.5} max={4} step={0.5} onChange={setR} aria="Length of the error" show={(v) => num(v, 1)} />
      </div>
      <LwPlane p={p} B={B} arrows={false} label={`Error length ${num(r, 1)}: rounding with the ${which} basis decodes ${sweep.rounding} of ${ANGLES}, the closest point ${sweep.closest} of ${ANGLES}.`}>
        {(q) => (
          <g>
            <circle cx={q.sx(DECODE_POINT[0])} cy={q.sy(DECODE_POINT[1])} r={half * unit} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
            {pts.map(({ t, ok }, i) => (
              <circle key={i} cx={q.sx(t[0])} cy={q.sy(t[1])} r="2.4"
                fill={ok ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke={ok ? 'none' : 'var(--text-secondary)'} />
            ))}
            <circle cx={q.sx(DECODE_POINT[0])} cy={q.sy(DECODE_POINT[1])} r="3.2" fill="var(--text-primary)" />
            <text x={q.sx(DECODE_POINT[0]) + 5} y={q.sy(DECODE_POINT[1]) - 5} fontSize="9" fill="var(--text-primary)">P</text>
          </g>
        )}
      </LwPlane>
      <p className="fig-dm-readout">
        <span>Rounding decodes: <b>{sweep.rounding} of {ANGLES}</b></span>
        <span>Closest point decodes: <b>{sweep.closest} of {ANGLES}</b></span>
        <span>Half the shortest vector, λ₁/2 = <b>{num(half)}</b></span>
      </p>
    </div>
  )
}
