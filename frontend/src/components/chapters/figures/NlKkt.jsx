import { useState } from 'react'
import { KKT_PROBLEM, KKT_CANDIDATES, kktCheck } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, pt } from './nlShared.js'

/**
 * Fig. - Checking the KKT conditions at three points.
 *
 * Minimise (x − 2)² + (y − 1)² over the triangle x + y ≤ 2, x ≥ 0, y ≥ 0
 * (shaded). The circles are contours around the unconstrained minimum
 * (2, 1), which lies outside. At each candidate the arrow is −∇f, the
 * direction f falls fastest. At the answer it points straight out through
 * the active edge, so no feasible move lowers f.
 */

const OPTIONS = [
  { value: 'answer', label: '(1.5, 0.5)' },
  { value: 'interior', label: '(1, 0.5)' },
  { value: 'corner', label: '(2, 0)' },
]
const W = 260
const H = 200

export default function NlKkt() {
  const [which, setWhich] = useState('answer')
  const p = KKT_CANDIDATES[which]
  const c = kktCheck(KKT_PROBLEM, p)
  const s = scales({ W, H, padL: 20, padR: 10, padT: 10, padB: 20, x0: -0.3, x1: 2.7, y0: -0.3, y1: 1.95 })
  const g = KKT_PROBLEM.grad(p)
  const len = Math.hypot(g[0], g[1]) || 1
  const arrow = [-g[0] / len * 0.45, -g[1] / len * 0.45]
  const names = KKT_PROBLEM.constraints.map((k) => k.name)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Candidate point" options={OPTIONS} value={which} onChange={setWhich} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`At ${pt(p, 1)}: ${c.satisfied ? 'all KKT conditions hold, this is the minimum' : 'the KKT conditions fail'}.`}>
        <polygon points={[[0, 0], [2, 0], [0, 2]].map(([x, y]) => `${s.sx(x)},${s.sy(Math.min(y, 1.95))}`).join(' ')}
          fill="var(--ch-accent)" opacity="0.12" stroke="var(--ch-accent)" strokeWidth="1" />
        {[0.25, 0.5, 1, 1.5, 2.25].map((r2) => (
          <ellipse key={r2} cx={s.sx(2)} cy={s.sy(1)} rx={s.sx(2 + Math.sqrt(r2)) - s.sx(2)} ry={s.sy(1) - s.sy(1 + Math.sqrt(r2))}
            fill="none" stroke="var(--border-strong)" strokeWidth="0.7" />
        ))}
        <line x1={s.sx(-0.3)} y1={s.sy(0)} x2={s.sx(2.7)} y2={s.sy(0)} stroke="var(--border)" />
        <line x1={s.sx(0)} y1={s.sy(-0.3)} x2={s.sx(0)} y2={s.sy(1.95)} stroke="var(--border)" />
        <circle cx={s.sx(2)} cy={s.sy(1)} r="2.5" fill="var(--text-secondary)" />
        <text x={s.sx(2) + 5} y={s.sy(1) - 5} fontSize="8" fill="var(--text-secondary)">(2, 1)</text>
        <text x={s.sx(0.75)} y={s.sy(1.45)} fontSize="8" fill="var(--text-muted)">x + y = 2</text>
        <line x1={s.sx(p[0])} y1={s.sy(p[1])} x2={s.sx(p[0] + arrow[0])} y2={s.sy(p[1] + arrow[1])} stroke="var(--text-primary)" strokeWidth="1.6" markerEnd="url(#nl-kkt-head)" />
        <defs>
          <marker id="nl-kkt-head" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L6 3 L0 6 z" fill="var(--text-primary)" />
          </marker>
        </defs>
        <circle cx={s.sx(p[0])} cy={s.sy(p[1])} r="4" fill="var(--ch-accent)" />
        <text x={s.sx(p[0]) - 6} y={s.sy(p[1]) + 13} fontSize="8" textAnchor="end" fill="var(--text-primary)">−∇f</text>
      </svg>
      <p className="fig-dm-readout">
        <span>f = <b>{num(c.f)}</b></span>
        <span>Active: <b>{c.active.length ? c.active.map((i) => names[i]).join(' and ') : 'none'}</b></span>
        <span>μ = <b>({c.mu.map((m) => num(m, 1)).join(', ')})</b></span>
        <span>Stationary: <b>{c.stationary ? 'yes' : 'no'}</b></span>
        <span>Every μ ≥ 0: <b>{c.dualFeasible ? 'yes' : 'no'}</b></span>
        <span><b>{c.satisfied ? 'KKT holds: the minimum' : 'KKT fails: not the minimum'}</b></span>
      </p>
    </div>
  )
}
