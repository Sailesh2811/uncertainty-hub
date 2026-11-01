import { useState } from 'react'
import { binaryEntropy, surprise } from '../../../lib/info/shannon.js'
import { scales, path, svgStyle } from './deShared.js'
import Axes from './DeAxes.jsx'
import { ShSlider } from './ShControls.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the binary entropy h(p).
 *
 * Entropy is the average surprise. For two outcomes with probabilities p and
 * 1 − p it is h(p), which is 0 at p = 0 and p = 1 and peaks at 1 bit at
 * p = ½. The readout splits h(p) into the two terms of the average.
 */

const W = 280
const H = 160
const s = scales({ W, H, padL: 28, x0: 0, x1: 1, y0: 0, y1: 1.05 })

export default function ShBinary() {
  const [p, setP] = useState(0.1)
  const h = binaryEntropy(p)
  const t1 = p > 0 ? p * surprise(p) : 0
  const t0 = p < 1 ? (1 - p) * surprise(1 - p) : 0

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShSlider label="p" value={p} min={0} max={1} step={0.01} onChange={setP} aria="Probability p of outcome 1" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Binary entropy curve. At p = ${p.toFixed(2)}, h(p) = ${bits(h)} bits.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, 0.5, 1]} xLabel="p" yLabel="h(p) in bits" />
        <path d={path(binaryEntropy, 0, 1, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(p)} y1={s.bottom} x2={s.sx(p)} y2={s.sy(h)} stroke="var(--border-strong)" strokeDasharray="2 3" />
        <circle cx={s.sx(p)} cy={s.sy(h)} r="4" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>p × surprise(p): <b>{bits(t1)}</b></span>
        <span>(1 − p) × surprise(1 − p): <b>{bits(t0)}</b></span>
        <span>h(p): <b>{bits(h)}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}: h(p) is ${bits(h)} bits.`} />
    </div>
  )
}
