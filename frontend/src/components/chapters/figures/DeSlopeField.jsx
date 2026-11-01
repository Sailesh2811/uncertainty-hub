import { useState } from 'react'
import { decay } from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - the direction field of dx/dt = −x/τ with τ = 1.
 *
 * Each short dash has the slope the equation demands at its point. The
 * faint curves are solutions from several starting values; the cyan one
 * starts at the chosen x(0), so one initial value picks one curve.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 3, y0: -2, y1: 2 })
const T = [0, 0.5, 1, 1.5, 2, 2.5, 3]
const X = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]

export default function DeSlopeField() {
  const [x0, setX0] = useState(1.5)
  const at1 = decay(x0, 1, 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>x(0)</span>
          <input type="range" min="-2" max="2" step="0.1" value={x0} onChange={(e) => setX0(Number(e.target.value))}
            aria-label="Starting value x of 0" aria-valuetext={x0.toFixed(1)} />
          <b>{signed(x0, 1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Direction field of dx/dt = −x. The highlighted solution starts at ${x0.toFixed(1)} and is ${at1.toFixed(2)} at t = 1.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[-2, -1, 0, 1, 2]} fmtY={(v) => signed(v)} xLabel="t / τ" yLabel="x" y0Line={0} />
        {T.flatMap((t) => X.map((x) => {
          const slope = -x
          const dt = 0.18 / Math.sqrt(1 + slope * slope)
          return (
            <line key={`${t},${x}`} x1={s.sx(t - dt)} y1={s.sy(x - slope * dt)} x2={s.sx(t + dt)} y2={s.sy(x + slope * dt)}
              stroke="var(--text-muted)" strokeWidth="1" />
          )
        }))}
        {[-2, -1, 1, 2].map((a) => (
          <path key={a} d={path((t) => decay(a, 1, t), 0, 3, s.sx, s.sy, 60)} fill="none" stroke="var(--ch-accent)" strokeOpacity="0.35" />
        ))}
        <path d={path((t) => decay(x0, 1, t), 0, 3, s.sx, s.sy, 90)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(0)} cy={s.sy(x0)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>x(0): <b>{signed(x0, 2)}</b></span>
        <span>x at t = τ: <b>{signed(at1, 2)}</b></span>
      </p>
      <SettledReadout text={`Starting at ${x0.toFixed(1)}, x at t equals tau is ${at1.toFixed(2)}.`} />
    </div>
  )
}
