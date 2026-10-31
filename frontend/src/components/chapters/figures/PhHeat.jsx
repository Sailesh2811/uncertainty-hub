import { useState } from 'react'
import { debyeFraction, einsteinFraction, debyeT3Fraction } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - heat capacity: Dulong-Petit, Einstein, Debye and the T³ law.
 *
 * C as a fraction of the Dulong-Petit value 3NkB, against T/θ, with the
 * same θ for the Einstein and Debye models. At high T both reach 1. At low T
 * the Einstein curve dies exponentially while the Debye curve follows
 * (4π⁴/5)(T/θ)³, which is what measured insulators do.
 */

const W = 300
const H = 150

export default function PhHeat() {
  const [r, setR] = useState(0.1)
  const s = scales({ W, H, x0: 0, x1: 1.2, y0: 0, y1: 1.1 })
  const d = debyeFraction(r, 1)
  const e = einsteinFraction(r, 1)
  const t3 = debyeT3Fraction(r, 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="T/θ" value={r} min={0.05} max={1.2} step={0.05} onChange={setR} aria="Temperature over theta" show={(v) => num(v, 2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At T over theta = ${num(r, 2)} the Debye heat capacity is ${num(d, 4)} of the Dulong-Petit value and the Einstein one ${num(e, 4)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="T/θ" yLabel="C / 3NkB" fmtX={(v) => num(v, 1)} fmtY={(v) => num(v, 1)} />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <path d={curve((x) => Math.min(debyeT3Fraction(x, 1), 1.1), 0.001, 0.25, s.sx, s.sy, 80)} fill="none" stroke="var(--text-secondary)" strokeWidth="1" strokeDasharray="2 2" />
        <path d={curve((x) => einsteinFraction(x, 1), 0.01, 1.2, s.sx, s.sy, 120)} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
        <path d={curve((x) => debyeFraction(x, 1), 0.01, 1.2, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(r)} y1={s.top} x2={s.sx(r)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1" />
        <text x={s.sx(1.18)} y={s.sy(1) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">Dulong-Petit</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Debye: <b>{num(d, 4)}</b></span>
        <span>Einstein: <b>{num(e, 4)}</b></span>
        <span>T³ law: <b>{num(t3, 4)}</b></span>
      </p>
    </div>
  )
}
