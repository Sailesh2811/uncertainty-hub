import { useState } from 'react'
import { SPLIT, dualAscent, splitOptimum } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Dual ascent sets a price.
 *
 * Three units with costs ½ aᵢ xᵢ² (a = 1, 2, 4) must together make 7. A
 * coordinator posts a price y; each unit picks its own output xᵢ = y/aᵢ
 * without seeing the others; the coordinator then moves the price by the
 * shortfall. The curve is the price after each round; the dashed line is the
 * right price, 4, where the outputs are 4, 2 and 1.
 */

const STEPS = [0.25, 0.5, 1, 1.2]
const W = 300
const H = 170
const ROUNDS = 20

export default function NlDual() {
  const [step, setStep] = useState(0.5)
  const run = dualAscent(SPLIT, { step, maxIter: ROUNDS })
  const hist = run.history.slice(0, ROUNDS + 1)
  const opt = splitOptimum()
  const s = scales({ W, H, x0: 0, x1: ROUNDS, y0: -2, y1: 10 })
  const clip = (v) => Math.max(-2, Math.min(10, v))
  const last = hist[hist.length - 1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Price step α" options={STEPS.map((v) => ({ value: v, label: `α = ${v}` }))} value={step} onChange={setStep} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`With step ${step}, ${run.iterations == null ? 'the price never settles' : `the price settles at 4 after ${run.iterations} rounds`}.`}>
        <Axes s={s} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 4, 8]} xLabel="round" yLabel="price y" fmtY={(t) => num(t, 0)} />
        <line x1={s.left} y1={s.sy(opt.y)} x2={s.right} y2={s.sy(opt.y)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={hist.map((h, i) => `${i ? 'L' : 'M'}${s.sx(h.k).toFixed(1)} ${s.sy(clip(h.y)).toFixed(1)}`).join('')} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {hist.map((h) => <circle key={h.k} cx={s.sx(h.k)} cy={s.sy(clip(h.y))} r="2" fill="var(--ch-accent)" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Rounds to agree within 10<sup>−6</sup>: <b>{run.iterations == null ? 'never' : whole(run.iterations)}</b></span>
        <span>Outputs at round {last.k}: <b>{last.x.map((v) => num(v)).join(', ')}</b></span>
        <span>Stable for α below 2/1.75 = <b>1.14</b></span>
      </p>
    </div>
  )
}
