import { useState } from 'react'
import { expZ, dExpZ, parameterShift } from '../../../lib/programming/frameworks.js'
import { scales, path, svgStyle, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the parameter-shift rule on ⟨Z⟩ = cos θ.
 *
 * The curve is ⟨Z⟩ after RX(θ). The dot is the chosen θ. The two hollow dots
 * are the circuit run again at θ + π/2 and θ − π/2; half their difference is
 * the slope at θ, drawn as the cyan tangent. It equals −sin θ exactly.
 */

const W = 300
const H = 170
const s = scales({ W, H, x0: -Math.PI, x1: 2 * Math.PI, y0: -1.15, y1: 1.15, padL: 28, padB: 26 })
const TICKS = [-Math.PI, 0, Math.PI, 2 * Math.PI]
const tickName = (t) => (t === 0 ? '0' : t === Math.PI ? 'π' : t === -Math.PI ? '−π' : '2π')

export default function CpShift() {
  const [theta, setTheta] = useState(0.8)
  const f = expZ(theta)
  const plus = theta + Math.PI / 2
  const minus = theta - Math.PI / 2
  const grad = parameterShift(expZ, theta)
  const dx = 0.7
  const clampY = (y) => Math.max(-1.15, Math.min(1.15, y))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="θ" value={theta} min={0} max={3.1} step={0.1} onChange={setTheta} aria="Rotation angle theta" show={(v) => v.toFixed(1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`⟨Z⟩ = cos θ. At θ = ${theta.toFixed(1)} the value is ${f.toFixed(3)} and the parameter-shift slope is ${grad.toFixed(3)}.`}>
        <Axes s={s} xTicks={TICKS} yTicks={[-1, 0, 1]} fmtX={tickName} fmtY={(v) => signed(v)} xLabel="θ" yLabel="⟨Z⟩" y0Line={0} />
        <path d={path(expZ, -Math.PI, 2 * Math.PI, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={s.sx(theta - dx)} y1={s.sy(clampY(f - grad * dx))} x2={s.sx(theta + dx)} y2={s.sy(clampY(f + grad * dx))}
          stroke="var(--signal)" strokeWidth="2" />
        {[plus, minus].map((t) => (
          <g key={t}>
            <line x1={s.sx(t)} y1={s.sy(0)} x2={s.sx(t)} y2={s.sy(expZ(t))} stroke="var(--border-strong)" strokeDasharray="2 2" />
            <circle cx={s.sx(t)} cy={s.sy(expZ(t))} r="3.5" fill="var(--surface-soft)" stroke="var(--text-primary)" />
          </g>
        ))}
        <circle cx={s.sx(theta)} cy={s.sy(f)} r="4" fill="var(--text-primary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>f(θ + π/2): <b>{signed(expZ(plus), 3)}</b></span>
        <span>f(θ − π/2): <b>{signed(expZ(minus), 3)}</b></span>
        <span>Shift slope: <b>{signed(grad, 3)}</b></span>
        <span>−sin θ: <b>{signed(dExpZ(theta), 3)}</b></span>
      </p>
      <SettledReadout text={`θ ${theta.toFixed(1)}: shift slope ${grad.toFixed(3)}, exact ${dExpZ(theta).toFixed(3)}.`} />
    </div>
  )
}
