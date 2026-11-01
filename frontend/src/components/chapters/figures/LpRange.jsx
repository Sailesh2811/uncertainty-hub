import { useState } from 'react'
import { simplex, rhsRange, shadowPrices, FACTORY } from '../../../lib/optimisation/linear.js'
import { scales, svgStyle } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - sensitivity of the factory to plant 2's hours. The best profit Z
 * against b2 is straight while the optimal basis stays the same, with slope
 * equal to the shadow price 3/2. Outside 6 ≤ b2 ≤ 18 the basis changes and
 * so does the slope.
 */

const W = 270
const H = 170
const B2 = Array.from({ length: 25 }, (_, i) => i)
const ZS = B2.map((v) => simplex({ ...FACTORY, b: [4, v, 18] }).z.valueOf())
const RANGE = rhsRange(FACTORY, 1)

export default function LpRange() {
  const [b2, setB2] = useState(12)
  const s = scales({ W, H, padL: 30, x0: 0, x1: 24, y0: 0, y1: 50 })
  const res = simplex({ ...FACTORY, b: [4, b2, 18] })
  const price = shadowPrices(res)[1]
  const inside = b2 >= RANGE.low && b2 <= RANGE.high
  const d = B2.map((v, i) => `${i ? 'L' : 'M'}${s.sx(v).toFixed(1)} ${s.sy(ZS[i]).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Plant 2 hours b2" value={b2} min={0} max={24} step={1} onChange={setB2} aria="Plant 2 hours" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`Best profit against plant 2 hours. At b2 = ${b2} the best profit is ${res.z}.`}>
        <rect x={s.sx(RANGE.low)} y={s.top} width={s.sx(RANGE.high) - s.sx(RANGE.low)} height={s.bottom - s.top}
          fill="var(--ch-accent)" fillOpacity="0.1" />
        <Axes s={s} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 10, 20, 30, 40, 50]} xLabel="b2" yLabel="best Z" />
        <path d={d} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
        <circle cx={s.sx(b2)} cy={s.sy(res.z.valueOf())} r="4" fill="var(--ch-accent)" stroke="var(--text-primary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Best Z: <b>{String(res.z)}</b></span>
        <span>Shadow price of plant 2: <b>{String(price)}</b></span>
        <span>Same basis as at b2 = 12: <b>{inside ? 'yes' : 'no'}</b></span>
      </p>
      <p className="fig-dm-note">Shaded: the range {RANGE.low} ≤ b2 ≤ {RANGE.high}, where the optimal basis does not change.</p>
      <SettledReadout text={`b2 = ${b2}: best Z ${res.z}, shadow price ${price}.`} />
    </div>
  )
}
