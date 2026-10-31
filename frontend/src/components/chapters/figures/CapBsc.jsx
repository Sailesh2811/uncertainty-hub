import { useState } from 'react'
import { bscCapacity, h } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the capacity of a binary symmetric channel.
 *
 * The curve is C = 1 − h(f) for flip probability f from 0 to 1; the dot is
 * the chosen f. It falls to 0 at f = ½ and rises again: a channel that
 * always flips is as good as one that never does.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })

export default function CapBsc() {
  const [f, setF] = useState(0.1)
  const c = bscCapacity(f)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Flip probability f" value={f} min={0} max={1} step={0.01} onChange={setF} aria="Flip probability" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Capacity of the binary symmetric channel against the flip probability. At f ${f.toFixed(2)} the capacity is ${c.toFixed(3)} bits per use.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="f" yLabel="C (bits)" />
        <path d={path(bscCapacity, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(f)} y1={s.sy(0)} x2={s.sx(f)} y2={s.sy(c)} stroke="var(--border)" strokeDasharray="2 3" />
        <circle cx={s.sx(f)} cy={s.sy(c)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>h(f): <b>{h(f).toFixed(3)}</b></span>
        <span>C = 1 − h(f): <b>{c.toFixed(3)}</b> bits per use</span>
      </p>
      <SettledReadout text={`Flip probability ${f.toFixed(2)}: capacity ${c.toFixed(3)} bits per use.`} />
    </div>
  )
}
