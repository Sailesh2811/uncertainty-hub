import { useState } from 'react'
import { dispersionD, beta2, propagatePulse } from '../../../lib/comm/fibres.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A pulse spreading in single-mode fibre.
 *
 * A Gaussian pulse with T0 = 25 ps at 1550 nm, propagated numerically through
 * standard single-mode fibre (D from the G.652 approximation). The input is
 * dashed and the output solid, both on the same time axis; the output keeps
 * its energy, so as it spreads its peak drops.
 */

const LENGTHS = [0, 25, 50, 100]
const T0 = 25
const W = 280
const H = 150

export default function FbPulse() {
  const [L, setL] = useState(50)
  const D = dispersionD(1550)
  const b2 = beta2(D, 1550)
  const run = propagatePulse(T0, b2, Math.max(L, 1e-9), { N: 256, span: 16 * T0 * 4 })
  const s = scales({ W, H, padL: 26, padR: 8, padT: 8, padB: 26, x0: -200, x1: 200, y0: 0, y1: 1.05 })
  const line = (I) => run.t.map((x, i) => [x, I[i]]).filter(([x]) => x >= -200 && x <= 200)
    .map(([x, y], i) => `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(y).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Length" options={LENGTHS.map((l) => ({ value: l, label: `${l} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`After ${L} kilometres the pulse is ${num(run.ratio, 2)} times wider and its peak is ${num(Math.max(...run.output), 2)} of the input peak.`}>
        <Axes s={s} xTicks={[-200, -100, 0, 100, 200]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 1]} xLabel="time (ps)" yLabel="intensity" />
        <path d={line(run.input)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={line(run.output)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
      </svg>
      <p className="fig-dm-readout">
        <span>D at 1550 nm: <b>{num(D, 1)} ps/(nm km)</b></span>
        <span>Width ratio, computed: <b>{num(run.ratio, 2)}</b></span>
        <span>Formula √(1 + (L/L<sub>D</sub>)²): <b>{num(run.analytic, 2)}</b></span>
        <span>Peak: <b>{num(Math.max(...run.output), 2)}</b></span>
      </p>
    </div>
  )
}
