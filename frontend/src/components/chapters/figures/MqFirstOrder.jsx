import { useState } from 'react'
import { bathFromMHz, combRate, exactDecay, firstOrderLeft } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the probability of having left |e⟩, three ways, over 10 ns.
 *
 * Accent: the first-order sum over a comb of 41 modes, Σ 4g² sin²(Δk t/2)/Δk².
 * Dashed: the golden-rule straight line Γt. Cyan: the exact 1 − P(e) from
 * the solvable model. The first two agree once t is past the memory time;
 * both overshoot the exact curve as Γt grows, because first order never
 * empties |e⟩.
 */

const W = 280
const H = 150
const TMAX = 10
const s = scales({ W, H, x0: 0, x1: TMAX, y0: 0, y1: 1 })
const TIMES = Array.from({ length: 81 }, (_, i) => (i * TMAX) / 80)

export default function MqFirstOrder() {
  const [gMHz, setG] = useState(10)
  const [dMHz, setD] = useState(50)
  const model = bathFromMHz({ N: 41, gMHz, spacingMHz: dMHz })
  const gamma = combRate(model.g, model.spacing)
  const exact = exactDecay(TIMES, model)
  const ex = TIMES.map((t, i) => `${i ? 'L' : 'M'}${s.sx(t).toFixed(1)} ${s.sy(1 - exact[i]).toFixed(1)}`).join('')
  const at5 = { first: firstOrderLeft(5, model), line: gamma * 5, exact: 1 - exactDecay([5], model)[0] }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="g/2π (MHz)" value={gMHz} min={2} max={15} step={1} onChange={setG} aria="Coupling to each mode in megahertz" />
        <OsSlider label="δ/2π (MHz)" value={dMHz} min={20} max={100} step={5} onChange={setD} aria="Mode spacing in megahertz" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Probability of having left the excited state. Golden-rule rate ${gamma.toFixed(4)} per nanosecond. At 5 nanoseconds: first order ${at5.first.toFixed(3)}, Gamma t ${at5.line.toFixed(3)}, exact ${at5.exact.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 5, 10]} yTicks={[0, 0.5, 1]} xLabel="t (ns)" yLabel="P(left)" />
        <path d={path((t) => gamma * t, 0, TMAX, s.sx, s.sy, 20, 0, 1)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={path((t) => firstOrderLeft(t, model), 0, TMAX, s.sx, s.sy, 120, 0, 1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={ex} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Γ: <b>{gamma.toFixed(4)} per ns</b></span>
        <span>At 5 ns, first order: <b>{at5.first.toFixed(3)}</b></span>
        <span>Γt: <b>{at5.line.toFixed(3)}</b></span>
        <span>Exact: <b>{at5.exact.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Coupling ${gMHz}, spacing ${dMHz} megahertz: Gamma ${gamma.toFixed(4)} per nanosecond.`} />
    </div>
  )
}
