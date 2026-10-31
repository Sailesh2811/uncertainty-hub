import { useState } from 'react'
import { svgStyle, scales, path, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './qnShared.js'

/**
 * Fig. - the parameter-shift rule on f(θ) = cos θ, the output of the
 * Fig. 1 model at x = 0. The two hollow points sit at θ ± π/2; half the
 * difference of their heights is the slope at θ exactly, not approximately.
 * The short line is the tangent.
 */

const W = 300
const H = 170

export default function QnShift() {
  const [theta, setTheta] = useState(0.64)
  const s = scales({ W, H, x0: -1.8, x1: 4.8, y0: -1.1, y1: 1.1 })
  const f = Math.cos
  const plus = f(theta + Math.PI / 2)
  const minus = f(theta - Math.PI / 2)
  const shift = (plus - minus) / 2
  const slope = -Math.sin(theta)
  const half = 0.5
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Angle θ" value={theta} min={0} max={3.1} step={0.02} onChange={setTheta} aria="Angle theta in radians" show={(v) => `${v.toFixed(2)} rad`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Output cos theta. At theta ${theta.toFixed(2)} the shifted points give slope ${fmt(shift, 3)}, equal to minus sine theta, ${fmt(slope, 3)}.`}>
        <Axes s={s} xTicks={[-1, 0, 1, 2, 3, 4]} yTicks={[-1, 0, 1]} xLabel="θ (rad)" yLabel="f(θ) = cos θ" fmtX={(v) => signed(v)} fmtY={(v) => signed(v)} y0Line={0} />
        <path d={path(f, -1.8, 4.8, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(theta - half)} y1={s.sy(f(theta) - half * slope)} x2={s.sx(theta + half)} y2={s.sy(f(theta) + half * slope)} stroke="var(--text-primary)" strokeWidth="1.5" />
        <line x1={s.sx(theta - Math.PI / 2)} y1={s.sy(minus)} x2={s.sx(theta + Math.PI / 2)} y2={s.sy(plus)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <circle cx={s.sx(theta)} cy={s.sy(f(theta))} r="3.5" fill="var(--text-primary)" />
        <circle cx={s.sx(theta + Math.PI / 2)} cy={s.sy(plus)} r="3.5" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <circle cx={s.sx(theta - Math.PI / 2)} cy={s.sy(minus)} r="3.5" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <text x={s.sx(theta + Math.PI / 2) + 5} y={s.sy(plus) - 4} fontSize="7.5" fill="var(--text-secondary)">θ + π/2</text>
        <text x={s.sx(theta - Math.PI / 2) + 5} y={s.sy(minus) - 4} fontSize="7.5" fill="var(--text-secondary)">θ − π/2</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Shift rule: <b>{fmt(shift, 3)}</b></span>
        <span>Exact slope −sin θ: <b>{fmt(slope, 3)}</b></span>
        <span>Circuit runs: <b>2</b></span>
      </p>
      <SettledReadout text={`Theta ${theta.toFixed(2)}: shift rule ${fmt(shift, 3)}, exact slope ${fmt(slope, 3)}.`} />
    </div>
  )
}
