import { useState } from 'react'
import { TOY, lineDescent } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - gradient descent on the four points. Left: the line after k steps.
 * Right: the loss against the step number, clipped at 7, with the best
 * possible loss 0.175 dashed. Step size 0.1 settles in 29 steps; 0.2 is
 * faster but overshoots first; 0.25 is past 2/8.405 = 0.238 and diverges.
 */

const W = 300
const H = 150
const STEPS = 60
const RATES = [0.05, 0.1, 0.2, 0.25]

export default function MlDescent() {
  const [lr, setLr] = useState(0.1)
  const [k, setK] = useState(10)
  const path = lineDescent(TOY.xs, TOY.ys, { lr, steps: STEPS })
  const now = path[k]
  const left = scales({ W: 140, H, x0: -0.5, x1: 3.5, y0: 0, y1: 5 })
  const right = scales({ W: 160, H, x0: 0, x1: STEPS, y0: 0, y1: 7 })
  const clip = (v) => Math.max(0, Math.min(5, v))
  const curve = path.map((p, i) => `${i ? 'L' : 'M'}${right.sx(i).toFixed(1)} ${right.sy(Math.min(7, p.loss)).toFixed(1)}`).join('')
  const big = now.loss > 7

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Step size" options={RATES.map((r) => ({ value: r, label: `η = ${r}` }))} value={lr} onChange={setLr} />
        <OsSlider label="Steps k" value={k} min={0} max={STEPS} step={1} onChange={setK} aria="Number of gradient steps" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`Gradient descent with step size ${lr}. After ${k} steps the loss is ${now.loss.toFixed(4)}.`}>
        <Axes s={left} xTicks={[0, 1, 2, 3]} yTicks={[0, 2, 4]} xLabel="x" />
        {TOY.xs.map((x, i) => <circle key={x} cx={left.sx(x)} cy={left.sy(TOY.ys[i])} r="3" fill="var(--text-primary)" />)}
        <line x1={left.sx(-0.5)} y1={left.sy(clip(now.a - 0.5 * now.b))} x2={left.sx(3.5)} y2={left.sy(clip(now.a + 3.5 * now.b))}
          stroke="var(--ch-accent)" strokeWidth="2" />
        <g transform="translate(140 0)">
          <Axes s={right} xTicks={[0, 20, 40, 60]} yTicks={[0, 2, 4, 6]} xLabel="step" yLabel="loss" />
          <line x1={right.left} y1={right.sy(0.175)} x2={right.right} y2={right.sy(0.175)} stroke="var(--text-muted)" strokeDasharray="4 3" />
          <path d={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
          <circle cx={right.sx(k)} cy={right.sy(Math.min(7, now.loss))} r="3.5" fill="var(--text-primary)" />
        </g>
      </svg>
      <p className="fig-dm-readout">
        <span>Step {k}: a = {now.a.toFixed(3)}, b = {now.b.toFixed(3)}</span>
        <span>Loss: <b>{big ? now.loss.toExponential(2) : now.loss.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Step size ${lr}, ${k} steps: loss ${big ? now.loss.toExponential(2) : now.loss.toFixed(4)}.`} />
    </div>
  )
}
