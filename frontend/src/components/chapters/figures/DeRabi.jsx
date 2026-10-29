import { useState } from 'react'
import { rabiP1, rabiMax } from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - a qubit driven at Rabi frequency Ω/2π = 10 MHz.
 *
 * The curve is P1(t), the probability of finding the qubit in |1⟩ after
 * driving for t. On resonance it reaches 1 at 50 ns, the π pulse. Detune
 * the drive by Δ and the oscillation speeds up but never reaches 1: its top
 * is Ω²/(Ω² + Δ²).
 */

const OMEGA = 2 * Math.PI * 10e6
const W = 280
const H = 150
const s = scales({ W, H, x0: 0, x1: 200, y0: 0, y1: 1 })

export default function DeRabi() {
  const [ratio, setRatio] = useState(0)
  const D = ratio * OMEGA
  const top = rabiMax(OMEGA, D)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Δ / Ω</span>
          <input type="range" min="0" max="3" step="0.25" value={ratio} onChange={(e) => setRatio(Number(e.target.value))}
            aria-label="Detuning as a multiple of the Rabi frequency" aria-valuetext={ratio.toFixed(2)} />
          <b>{ratio.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Rabi oscillation with detuning ${ratio} times Omega: the largest probability of 1 is ${top.toFixed(2)}.`}>
        <Axes s={s} xTicks={[0, 50, 100, 150, 200]} yTicks={[0, 0.5, 1]} xLabel="t (ns)" yLabel="P1" />
        <line x1={s.left} y1={s.sy(top)} x2={s.right} y2={s.sy(top)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <path d={path((t) => rabiP1(t * 1e-9, OMEGA, D), 0, 200, s.sx, s.sy, 300)} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Largest P1: <b>{top.toFixed(2)}</b></span>
        <span>Oscillation: <b>{(10 * Math.hypot(1, ratio)).toFixed(1)} MHz</b></span>
      </p>
      <SettledReadout text={`Detuning ${ratio.toFixed(2)} Omega: largest probability ${top.toFixed(2)}.`} />
    </div>
  )
}
