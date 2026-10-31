import { useState } from 'react'
import { penaltyRun, augmentedRun } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle } from './deShared.js'
import { Chips, Pow10 } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Penalty against augmented Lagrangian.
 *
 * Minimise x² + 2y² with x + y = 1. Left group: the quadratic penalty at
 * ρ = 1, 10, 100, 1000, each solved exactly. Right group: the augmented
 * Lagrangian at a fixed ρ, round by round. Bar height is how far the answer
 * misses the constraint, |x + y − 1|, on a log scale. The penalty pays for
 * accuracy with a Hessian whose condition number grows like ρ.
 */

const RHOS = [1, 10, 100]
const W = 320
const H = 170
const LO = -7

export default function NlAugmented() {
  const [rho, setRho] = useState(10)
  const pen = penaltyRun([1, 10, 100, 1000])
  const aug = augmentedRun(rho, { iters: 6 })
  const bars = [
    ...pen.map((r) => ({ key: `p${r.rho}`, label: `ρ ${r.rho}`, v: r.violation, kind: 'penalty' })),
    ...aug.map((r) => ({ key: `a${r.k}`, label: `round ${r.k}`, v: r.violation, kind: 'aug' })),
  ]
  const top = 14
  const bottom = H - 34
  const sy = (v) => top + ((bottom - top) * (0 - Math.log10(Math.max(v, 10 ** LO)))) / (0 - LO)
  const bw = 20
  const x0 = 34
  const gap = 6
  const xOf = (i) => x0 + i * (bw + gap) + (i >= pen.length ? 12 : 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Augmented Lagrangian ρ" options={RHOS.map((r) => ({ value: r, label: `ρ = ${r}` }))} value={rho} onChange={setRho} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Penalty at ρ = 1000 misses the constraint by ${sci(pen[3].violation)}; the augmented Lagrangian at ρ = ${rho} misses it by ${sci(aug[5].violation)} after 6 rounds.`}>
        {[0, -2, -4, -6].map((e) => (
          <g key={e}>
            <line x1={x0 - 4} y1={sy(10 ** e)} x2={W - 6} y2={sy(10 ** e)} stroke="var(--border)" strokeWidth="0.6" />
            <Pow10 x={x0 - 6} y={sy(10 ** e) + 3} e={e} anchor="end" />
          </g>
        ))}
        {bars.map((b, i) => (
          <g key={b.key}>
            <rect x={xOf(i)} y={sy(b.v)} width={bw} height={bottom - sy(b.v)} fill={b.kind === 'penalty' ? 'var(--text-secondary)' : 'var(--ch-accent)'} opacity="0.85" />
            <text x={xOf(i) + bw / 2} y={bottom + 10} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{b.kind === 'penalty' ? `ρ ${b.label.slice(2)}` : `${i - pen.length + 1}`}</text>
          </g>
        ))}
        <text x={xOf(0)} y={H - 6} fontSize="8" fill="var(--text-secondary)">penalty, by ρ</text>
        <text x={xOf(pen.length)} y={H - 6} fontSize="8" fill="var(--text-secondary)">augmented, by round</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Penalty condition numbers: <b>{pen.map((r) => num(r.condition, 1)).join(', ')}</b></span>
        <span>Augmented, round 6: miss <b>{sci(aug[5].violation)}</b>, λ = <b>{num(aug[5].lambda, 4)}</b></span>
      </p>
    </div>
  )
}
