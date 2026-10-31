import { useState } from 'react'
import { g2Thermal } from '../../../lib/optics/coherence.js'
import { svgStyle, scales, path, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { fmt } from './ocShared.js'

/**
 * Fig. - g2(τ) for chaotic light, from the Siegert relation 1 + |g1(τ)|², for
 * a Lorentzian or Gaussian line of coherence time τc = 1 ns, against an ideal
 * laser's flat g2 = 1. The bunching peak is 2 at zero delay and about τc
 * wide on each side.
 */

const W = 300
const H = 160

export default function OcBunching() {
  const [shape, setShape] = useState('lorentzian')
  const s = scales({ W, H, x0: -3, x1: 3, y0: 0, y1: 2.15 })
  const at1 = g2Thermal(shape, 1, 1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Line shape" value={shape} onChange={setShape}
          options={[{ value: 'lorentzian', label: 'Lorentzian' }, { value: 'gaussian', label: 'Gaussian' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Second order coherence of thermal light with a ${shape} line: 2 at zero delay, ${fmt(at1, 3)} at one coherence time, 1 at long delays. The laser stays at 1.`}>
        <Axes s={s} xTicks={[-3, -2, -1, 0, 1, 2, 3]} yTicks={[0, 1, 2]} xLabel="τ / τc" yLabel="g2(τ)" fmtX={(v) => signed(v)} />
        <path d={path((t) => g2Thermal(shape, t, 1), -3, 3, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="5 3" />
        <text x={s.right} y={s.top + 10} fontSize="8" textAnchor="end" fill="var(--ch-accent)">thermal</text>
        <text x={s.right} y={s.sy(1) - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">laser</text>
      </svg>
      <p className="fig-dm-readout">
        <span>g2(0): <b>2.00</b></span>
        <span>g2(τc): <b>{fmt(at1, 3)}</b></span>
        <span>g2 at long delay: <b>1.00</b></span>
      </p>
      <SettledReadout text={`${shape} line: g2 at one coherence time is ${fmt(at1, 3)}.`} />
    </div>
  )
}
