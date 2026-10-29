import { useState } from 'react'
import { stepRT } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - reflection and transmission at a potential step.
 *
 * x axis: the energy E in units of the step height V0. Below 1 the particle
 * is always reflected (R = 1). Above 1 some is still reflected, falling
 * towards 0 as E grows; R + T = 1 everywhere.
 */

const W = 280
const H = 150
const s = scales({ W, H, x0: 0, x1: 4, y0: 0, y1: 1.05 })

export default function OpStep() {
  const [e, setE] = useState(2)
  const { R, T } = stepRT(e, 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>E / V0</span>
          <input type="range" min="0.1" max="4" step="0.05" value={e} onChange={(ev) => setE(Number(ev.target.value))}
            aria-label="Energy over step height" aria-valuetext={e.toFixed(2)} />
          <b>{e.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At E over V0 of ${e.toFixed(2)}, reflection ${R.toFixed(3)} and transmission ${T.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4]} yTicks={[0, 0.5, 1]} xLabel="E / V0" />
        <path d={path((x) => stepRT(x, 1).R, 0.001, 4, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => stepRT(x, 1).T, 0.001, 4, s.sx, s.sy, 300)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <text x={s.sx(3.9)} y={s.sy(0.08)} fontSize="8" textAnchor="end" fill="var(--text-secondary)">R</text>
        <text x={s.sx(3.9)} y={s.sy(0.92)} fontSize="8" textAnchor="end" fill="var(--text-secondary)">T</text>
        <line x1={s.sx(e)} y1={s.top} x2={s.sx(e)} y2={s.bottom} stroke="var(--text-muted)" strokeDasharray="3 3" />
      </svg>

      <p className="fig-dm-readout">
        <span>R: <b>{R.toFixed(3)}</b></span>
        <span>T: <b>{T.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`E over V0 ${e.toFixed(2)}: reflected ${R.toFixed(3)}, transmitted ${T.toFixed(3)}.`} />
    </div>
  )
}
