import { useState } from 'react'
import { A_OBS, eigenpairs, outcomes, qubitState } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { f, fv } from './pdShared.js'

/**
 * Fig. - the Born rule as a projection.
 *
 * The state cos(θ/2)|0⟩ + sin(θ/2)|1⟩ is a unit arrow in the real plane, at
 * angle θ/2 from |0⟩. The dashed lines are the eigenvectors of A. Each
 * dotted drop is the projection onto one of them; its squared length is the
 * probability of that outcome, and its direction is the state after it.
 */

const W = 220
const H = 220
const c = { x: W / 2, y: H / 2 }
const S = 85
const pt = (x, y) => [c.x + S * x, c.y - S * y]
const PAIRS = eigenpairs(A_OBS)

export default function PdProjection() {
  const [theta, setTheta] = useState(0)
  const psi = qubitState(theta, 0)
  const outs = outcomes(A_OBS, psi)
  const [sx, sy] = pt(psi[0].re, psi[1].re)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="360" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Polar angle theta of the state" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`At theta ${theta} degrees, outcome 2 has probability ${f(outs[0].p)} and outcome minus 3 has probability ${f(outs[1].p)}.`}>
        <circle cx={c.x} cy={c.y} r={S} fill="none" stroke="var(--border)" />
        <line x1={4} y1={c.y} x2={W - 4} y2={c.y} stroke="var(--border-strong)" />
        <line x1={c.x} y1={4} x2={c.x} y2={H - 4} stroke="var(--border-strong)" />
        <text x={W - 6} y={c.y - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">|0⟩</text>
        <text x={c.x + 4} y={12} fontSize="8" fill="var(--text-muted)">|1⟩</text>
        {PAIRS.map((p, i) => {
          const u = [p.vector[0].re, p.vector[1].re]
          const [x1, y1] = pt(-1.2 * u[0], -1.2 * u[1])
          const [x2, y2] = pt(1.2 * u[0], 1.2 * u[1])
          const amp = psi[0].re * u[0] + psi[1].re * u[1]
          const [fx, fy] = pt(amp * u[0], amp * u[1])
          return (
            <g key={p.value}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-muted)" strokeDasharray="4 3" />
              <text x={x2} y={y2 + (u[1] >= 0 ? -3 : 10)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">a = {f(p.value, 0)}</text>
              <line x1={sx} y1={sy} x2={fx} y2={fy} stroke="var(--signal)" strokeDasharray="1.5 2.5" />
              <line x1={c.x} y1={c.y} x2={fx} y2={fy} stroke="var(--signal)" strokeWidth="3" opacity="0.6" />
              <text x={fx + (i ? -6 : 6)} y={fy + 12} fontSize="8" textAnchor={i ? 'end' : 'start'} fill="var(--signal)">{f(outs[i].p, 2)}</text>
            </g>
          )
        })}
        <line x1={c.x} y1={c.y} x2={sx} y2={sy} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={sx} cy={sy} r="3" fill="var(--ch-accent)" />
        <text x={sx + 6} y={sy - 4} fontSize="9" fill="var(--ch-accent)">|ψ⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>p(2) = <b>{f(outs[0].p)}</b>, state after: <b>{outs[0].post ? fv(outs[0].post, 2) : '·'}</b></span>
        <span>p(−3) = <b>{f(outs[1].p)}</b>, state after: <b>{outs[1].post ? fv(outs[1].post, 2) : '·'}</b></span>
      </p>
      <SettledReadout text={`Theta ${theta} degrees: probability of 2 is ${f(outs[0].p)}, of minus 3 is ${f(outs[1].p)}.`} />
    </div>
  )
}
