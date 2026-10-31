import { useState } from 'react'
import { expMinusTwoX, newton1d } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Newton-Raphson on g(x) = eˣ − 2x.
 *
 * Newton looks for g′(x) = 0. The curve is g′(x) = eˣ − 2; each step follows
 * the tangent at the current x down to where it crosses zero. From x = 0 the
 * errors |x − ln 2| fall 0.693, 0.307, 0.0426, 8.95 × 10⁻⁴, 4.0 × 10⁻⁷: the
 * number of correct digits roughly doubles each step.
 */

const W = 300
const H = 170
const STEP_OPTIONS = [1, 2, 3, 4, 5].map((k) => ({ value: k, label: `${k} step${k === 1 ? '' : 's'}` }))

export default function NlNewton() {
  const [steps, setSteps] = useState(2)
  const it = newton1d(expMinusTwoX, 0, 5)
  const s = scales({ W, H, x0: -0.2, x1: 1.2, y0: -1.2, y1: 1.4 })
  const shown = it.slice(0, steps + 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Newton steps" options={STEP_OPTIONS} value={steps} onChange={setSteps} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`After ${steps} Newton steps from x = 0 the iterate is ${num(it[steps].x, 6)}, error ${sci(it[steps].error)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[-1, 0, 1]} xLabel="x" yLabel="g′(x) = eˣ − 2" fmtX={(t) => num(t, 1)} fmtY={(t) => num(t, 0)} y0Line={0} />
        <path d={path(expMinusTwoX.d1, -0.2, 1.2, s.sx, s.sy, 160, -1.2, 1.4)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {shown.slice(0, -1).map((p, i) => {
          const next = shown[i + 1].x
          const y = expMinusTwoX.d1(p.x)
          return (
            <g key={i}>
              <line x1={s.sx(p.x)} y1={s.sy(0)} x2={s.sx(p.x)} y2={s.sy(y)} stroke="var(--text-secondary)" strokeDasharray="2 2" />
              <line x1={s.sx(p.x)} y1={s.sy(y)} x2={s.sx(next)} y2={s.sy(0)} stroke="var(--text-primary)" strokeWidth="1.2" />
              <circle cx={s.sx(p.x)} cy={s.sy(y)} r="2.5" fill="var(--text-primary)" />
            </g>
          )
        })}
        <circle cx={s.sx(it[steps].x)} cy={s.sy(0)} r="3.5" fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={s.sx(Math.log(2))} y={s.sy(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">ln 2</text>
      </svg>
      <table className="fig-bell-table" aria-label="Newton iterates and errors">
        <thead><tr><th scope="col">Step</th><th scope="col">x</th><th scope="col">Error |x − ln 2|</th></tr></thead>
        <tbody>
          {it.map((p, k) => (
            <tr key={k} style={{ opacity: k <= steps ? 1 : 0.35 }}>
              <td>{k}</td><td>{num(p.x, 6)}</td><td>{sci(p.error)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
