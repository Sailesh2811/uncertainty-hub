import { useState } from 'react'
import { quadratic, descend, QUAD_START, predictedSteps, gdRate, gdBestRate } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, whole, iteratePath } from './nlShared.js'

/**
 * Fig. - Gradient descent in a stretched bowl.
 *
 * Contours of f = ½(x² + κy²) and the first iterates of gradient descent
 * from (1, 1). With step 1/L the steep y direction is removed in one step and
 * the shallow x direction shrinks by (1 − 1/κ) per step. With the best fixed
 * step 2/(L + μ) the iterate zig-zags across the valley and both directions
 * shrink by (κ − 1)/(κ + 1). Either way the step count grows like κ.
 */

const KAPPAS = [2, 10, 100]
const STEPS = [{ value: 'L', label: 'Step 1/L' }, { value: 'best', label: 'Step 2/(L + μ)' }]
const W = 240
const H = 240

function ellipse(c, kappa, s) {
  const a = Math.sqrt(2 * c)
  const b = Math.sqrt((2 * c) / kappa)
  return <ellipse key={c} cx={s.sx(0)} cy={s.sy(0)} rx={s.sx(a) - s.sx(0)} ry={s.sy(0) - s.sy(b)} fill="none" stroke="var(--border-strong)" strokeWidth="0.7" />
}

export default function NlDescent() {
  const [kappa, setKappa] = useState(10)
  const [step, setStep] = useState('L')
  const fn = quadratic(kappa)
  const alpha = step === 'L' ? 1 / kappa : 2 / (kappa + 1)
  const run = descend(fn, QUAD_START, { method: 'gd', step: alpha })
  const rate = step === 'L' ? gdRate(kappa) : gdBestRate(kappa)
  const s = scales({ W, H, padL: 10, padR: 10, padT: 10, padB: 10, x0: -1.15, x1: 1.15, y0: -1.15, y1: 1.15 })
  const levels = [0.02, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32].filter((c) => c <= fn.f(QUAD_START) * 1.2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Condition number" options={KAPPAS.map((k) => ({ value: k, label: `κ = ${k}` }))} value={kappa} onChange={setKappa} />
        <Chips label="Step size" options={STEPS} value={step} onChange={setStep} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`Gradient descent on a bowl with condition number ${kappa}: ${run.iterations} steps to get within one millionth of the minimum.`}>
        <line x1={s.left} y1={s.sy(0)} x2={s.right} y2={s.sy(0)} stroke="var(--border)" />
        <line x1={s.sx(0)} y1={s.top} x2={s.sx(0)} y2={s.bottom} stroke="var(--border)" />
        {levels.map((c) => ellipse(c, kappa, s))}
        <path d={iteratePath(run.path, s.sx, s.sy, 60)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
        {run.path.slice(0, 60).map((p, i) => <circle key={i} cx={s.sx(p[0])} cy={s.sy(p[1])} r={i === 0 ? 3.5 : 1.8} fill="var(--ch-accent)" />)}
        <circle cx={s.sx(0)} cy={s.sy(0)} r="3" fill="none" stroke="var(--text-primary)" />
        <text x={s.sx(1)} y={s.sy(1) - 6} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">start (1, 1)</text>
        <text x={s.right - 2} y={s.sy(0) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">x</text>
        <text x={s.sx(0) + 4} y={s.top + 8} fontSize="8" fill="var(--text-muted)">y</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Error shrinks by <b>{num(rate, 3)}</b> a step</span>
        <span>Steps to 10<sup>−6</sup>: <b>{whole(run.iterations)}</b> (theory {whole(predictedSteps(rate))})</span>
      </p>
    </div>
  )
}
