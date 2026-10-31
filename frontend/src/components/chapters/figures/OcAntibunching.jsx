import { useState } from 'react'
import { g2Emitter, excitedSteady } from '../../../lib/optics/coherence.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { fmt } from './ocShared.js'

/**
 * Fig. - g2(τ) for light from one two-level atom driven on resonance, for
 * three drive strengths Ω/Γ, time in units of the excited-state lifetime
 * 1/Γ. It starts at 0 at every drive strength. Weak drive rises smoothly as
 * (1 − e^(−Γτ/2))²; strong drive overshoots 1 in damped Rabi oscillations.
 */

const W = 300
const H = 160
const DRIVES = [0.25, 1, 3]

export default function OcAntibunching() {
  const [om, setOm] = useState(0.25)
  const s = scales({ W, H, x0: 0, x1: 8, y0: 0, y1: 1.6 })
  let peak = 0
  for (let t = 0; t <= 8; t += 0.01) peak = Math.max(peak, g2Emitter(t, om))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Drive strength" value={om} onChange={setOm}
          options={DRIVES.map((d) => ({ value: d, label: `Ω = ${d} Γ` }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Second order coherence of one driven atom at drive ${om} times the decay rate: 0 at zero delay, at most ${fmt(peak)}, tending to 1.`}>
        <Axes s={s} xTicks={[0, 2, 4, 6, 8]} yTicks={[0, 0.5, 1, 1.5]} xLabel="Γτ" yLabel="g2(τ)" fmtY={(v) => v.toFixed(1)} />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--text-secondary)" strokeDasharray="5 3" />
        <path d={path((t) => g2Emitter(t, om), 0, 8, s.sx, s.sy, 400)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <text x={s.right} y={s.sy(1) - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">laser, and long delays</text>
      </svg>
      <p className="fig-dm-readout">
        <span>g2(0): <b>0.00</b></span>
        <span>g2(1/Γ): <b>{fmt(g2Emitter(1, om), 3)}</b></span>
        <span>Largest g2: <b>{fmt(peak)}</b></span>
        <span>Excited population: <b>{fmt(excitedSteady(om), 3)}</b></span>
      </p>
      <SettledReadout text={`Drive ${om} times the decay rate: g2 at one lifetime ${fmt(g2Emitter(1, om), 3)}, largest ${fmt(peak)}.`} />
    </div>
  )
}
