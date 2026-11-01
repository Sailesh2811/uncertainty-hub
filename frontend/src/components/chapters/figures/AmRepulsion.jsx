import { useState } from 'react'
import { twoLevel } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle, signed } from './deShared.js'

/**
 * Fig. - two levels push apart.
 *
 * Levels at 0 and Δ = 1, coupled by g. Solid: the exact levels
 * ½ ± √(¼ + g²). Dashed: second order, −g² and 1 + g². The first-order
 * estimate is the flat pair 0 and 1, because the coupling has no diagonal
 * part. Drag g: the levels repel, and second order tracks them while g is
 * small next to Δ.
 */

const W = 280
const H = 180
const s = scales({ W, H, x0: 0, x1: 0.6, y0: -0.6, y1: 1.6 })

export default function AmRepulsion() {
  const [g, setG] = useState(0.1)
  const r = twoLevel(1, g)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>g</span>
          <input type="range" min="0" max="0.6" step="0.05" value={g} onChange={(e) => setG(Number(e.target.value))}
            aria-label="Coupling g" aria-valuetext={g.toFixed(2)} />
          <b>{g.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Coupling ${g.toFixed(2)}: exact levels ${r.exactA.toFixed(3)} and ${r.exactB.toFixed(3)}; second order ${r.secondA.toFixed(3)} and ${r.secondB.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.2, 0.4, 0.6]} yTicks={[-0.5, 0, 0.5, 1, 1.5]} fmtY={(v) => signed(v, 1)} xLabel="coupling g" y0Line={0} />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--border)" />
        <path d={path((x) => twoLevel(1, x).exactA, 0, 0.6, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => twoLevel(1, x).exactB, 0, 0.6, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => -x * x, 0, 0.6, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={path((x) => 1 + x * x, 0, 0.6, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <circle cx={s.sx(g)} cy={s.sy(r.exactA)} r="3.5" fill="var(--signal)" />
        <circle cx={s.sx(g)} cy={s.sy(r.exactB)} r="3.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Lower, exact: <b>{signed(r.exactA, 4)}</b></span>
        <span>Lower, second order: <b>{signed(r.secondA, 4)}</b></span>
        <span>Gap: <b>{r.split.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Coupling ${g.toFixed(2)}: lower level ${r.exactA.toFixed(4)} exact, ${r.secondA.toFixed(4)} at second order.`} />
    </div>
  )
}
