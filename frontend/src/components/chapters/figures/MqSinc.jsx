import { useState } from 'react'
import { transitionProbability, firstZero, TAU, SINC_V } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - first-order transition probability against detuning.
 *
 * P(Δ, t) = 4V² sin²(Δt/2)/Δ² for V = 0.002 rad/ns, with the detuning in
 * MHz (Δ/2π). The y axis is fixed, so the peak V²t² visibly grows as t² and
 * the first zero 1/t (in MHz, Δ/2π = 1000/t with t in ns) closes in.
 */

const W = 280
const H = 150
const s = scales({ W, H, x0: -40, x1: 40, y0: 0, y1: 0.16 })

export default function MqSinc() {
  const [t, setT] = useState(100)
  const peak = SINC_V * SINC_V * t * t
  const zeroMHz = (firstZero(t) / TAU) * 1000
  const area = TAU * SINC_V * SINC_V * t
  const f = (mhz) => transitionProbability(SINC_V, (TAU * mhz) / 1000, t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="t (ns)" value={t} min={20} max={200} step={10} onChange={setT} aria="Time in nanoseconds" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Transition probability against detuning after ${t} nanoseconds. Peak ${peak.toFixed(3)}, first zero at ${zeroMHz.toFixed(1)} megahertz.`}>
        <Axes s={s} xTicks={[-40, -20, 0, 20, 40]} yTicks={[0, 0.08, 0.16]} xLabel="Δ/2π (MHz)" yLabel="P" />
        <path d={path(f, -40, 40, s.sx, s.sy, 400, 0, 0.16)} fill="var(--ch-accent)" fillOpacity="0.15" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {zeroMHz <= 40 && [-zeroMHz, zeroMHz].map((z) => (
          <line key={z} x1={s.sx(z)} y1={s.bottom} x2={s.sx(z)} y2={s.bottom - 6} stroke="var(--text-secondary)" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Peak V²t²: <b>{peak.toFixed(3)}</b></span>
        <span>First zero: <b>±{zeroMHz.toFixed(1)} MHz</b></span>
        <span>Area 2πV²t: <b>{(area * 1000).toFixed(2)} × 10⁻³</b></span>
      </p>
      <SettledReadout text={`At ${t} nanoseconds the peak is ${peak.toFixed(3)} and the first zero is at ${zeroMHz.toFixed(1)} megahertz.`} />
    </div>
  )
}
