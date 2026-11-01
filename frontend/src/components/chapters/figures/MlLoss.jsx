import { useState } from 'react'
import { TOY, lineLoss } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - a model, a loss and four points. The line ŷ = a + b x is drawn
 * through the four points (0, 1), (1, 2), (2, 2), (3, 4); each residual is a
 * vertical segment; the readout is the mean squared error. The guess a = 1,
 * b = 1 gives 0.250; the least-squares line a = b = 0.9 gives 0.175.
 */

const W = 240
const H = 170

export default function MlLoss() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  const s = scales({ W, H, x0: -0.5, x1: 3.5, y0: 0, y1: 5 })
  const loss = lineLoss(a, b, TOY.xs, TOY.ys)
  const yAt = (x) => a + b * x

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Intercept a" value={a} min={0} max={2} step={0.1} onChange={setA} aria="Intercept a" show={(v) => v.toFixed(1)} />
        <OsSlider label="Slope b" value={b} min={0} max={2} step={0.1} onChange={setB} aria="Slope b" show={(v) => v.toFixed(1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`The line y = ${a.toFixed(1)} + ${b.toFixed(1)} x through four points. Mean squared error ${loss.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 2, 4]} xLabel="x" yLabel="y" />
        <line x1={s.sx(-0.5)} y1={s.sy(Math.max(0, Math.min(5, yAt(-0.5))))} x2={s.sx(3.5)} y2={s.sy(Math.max(0, Math.min(5, yAt(3.5))))}
          stroke="var(--ch-accent)" strokeWidth="2" />
        {TOY.xs.map((x, i) => (
          <g key={x}>
            <line x1={s.sx(x)} y1={s.sy(TOY.ys[i])} x2={s.sx(x)} y2={s.sy(Math.max(0, Math.min(5, yAt(x))))}
              stroke="var(--text-secondary)" strokeDasharray="3 2" />
            <circle cx={s.sx(x)} cy={s.sy(TOY.ys[i])} r="3.5" fill="var(--text-primary)" />
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Prediction ŷ = {a.toFixed(1)} + {b.toFixed(1)} x</span>
        <span>Mean squared error: <b>{loss.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Intercept ${a.toFixed(1)}, slope ${b.toFixed(1)}: mean squared error ${loss.toFixed(3)}.`} />
    </div>
  )
}
