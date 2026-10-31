import { useState } from 'react'
import { cosPotential, parabola, parabolaError } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - near its minimum, any smooth potential is a parabola.
 *
 * The potential 1 − cos φ (the shape of a pendulum's, and of a transmon's
 * Josephson energy) against its Taylor parabola φ²/2. Drag φ: the gap is
 * a fraction of a percent near the bottom and grows as φ⁴ further out.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: -Math.PI, x1: Math.PI, y0: 0, y1: 2.2 })

export default function HoPotential() {
  const [phi, setPhi] = useState(0.5)
  const v = cosPotential(phi)
  const q = parabola(phi)
  const err = parabolaError(phi)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>φ (rad)</span>
          <input type="range" min="0.1" max="3" step="0.1" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Displacement phi" aria-valuetext={`${phi.toFixed(1)} radians`} />
          <b>{phi.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At phi ${phi.toFixed(1)} the potential is ${v.toFixed(3)} and the parabola ${q.toFixed(3)}, ${(err * 100).toFixed(1)} percent higher.`}>
        <Axes s={s} xTicks={[-3, -2, -1, 0, 1, 2, 3]} yTicks={[0, 1, 2]} fmtX={(t) => signed(t)} xLabel="φ (rad)" yLabel="V" />
        <path d={path(parabola, -Math.PI, Math.PI, s.sx, s.sy, 200, 0, 2.2)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" strokeWidth="1.5" />
        <path d={path(cosPotential, -Math.PI, Math.PI, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(phi)} y1={s.sy(v)} x2={s.sx(phi)} y2={s.sy(Math.min(q, 2.2))} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(phi)} cy={s.sy(v)} r="3" fill="var(--signal)" />
        <text x={s.sx(-2.6)} y={s.sy(2.0)} fontSize="8" fill="var(--text-muted)">parabola</text>
        <text x={s.sx(1.9)} y={s.sy(1.55)} fontSize="8" fill="var(--ch-accent)">1 − cos φ</text>
      </svg>

      <p className="fig-dm-readout">
        <span>1 − cos φ: <b>{v.toFixed(3)}</b></span>
        <span>φ²/2: <b>{q.toFixed(3)}</b></span>
        <span>Parabola too high by: <b>{(err * 100).toFixed(1)}%</b></span>
      </p>
      <SettledReadout text={`Phi ${phi.toFixed(1)}: parabola ${(err * 100).toFixed(1)} percent too high.`} />
    </div>
  )
}
