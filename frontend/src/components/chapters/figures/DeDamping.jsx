import { useState } from 'react'
import {
  characteristicRoots, homogeneous, qFactor, regime, REGIME_NAMES,
} from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - the damped oscillator x'' + γx' + ω0²x = 0 with ω0 = 10 rad/s,
 * released from x(0) = 1 at rest.
 *
 * Drag γ through the three regimes. Underdamped motion rings inside the
 * dashed envelope ±e^(−γt/2); critical damping (γ = 20) returns fastest
 * without crossing zero; overdamped motion creeps back.
 */

const W0 = 10
const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 2, y0: -1, y1: 1 })

const root = (r) => (Math.abs(r.im) < 1e-9 ? signed(r.re, 2) : `${signed(r.re, 2)} ${r.im < 0 ? '−' : '+'} ${Math.abs(r.im).toFixed(2)}i`)

export default function DeDamping() {
  const [g, setG] = useState(1)
  const kind = regime(W0, g)
  const roots = characteristicRoots(W0, g)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>γ (1/s)</span>
          <input type="range" min="0" max="30" step="0.5" value={g} onChange={(e) => setG(Number(e.target.value))}
            aria-label="Damping rate gamma" aria-valuetext={`${g}, ${REGIME_NAMES[kind]}`} />
          <b>{g.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Damped oscillator with gamma ${g}: ${REGIME_NAMES[kind]}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[-1, 0, 1]} fmtY={(v) => signed(v)} xLabel="t (s)" yLabel="x" y0Line={0} />
        {kind === 'under' && g > 0 && [1, -1].map((k) => (
          <path key={k} d={path((t) => k * Math.exp((-g * t) / 2), 0, 2, s.sx, s.sy, 60)} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
        ))}
        <path d={path((t) => homogeneous(t, 1, 0, W0, g), 0, 2, s.sx, s.sy, 300, -1, 1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Regime: <b>{REGIME_NAMES[kind]}</b></span>
        <span>Roots: <b>{root(roots[0])}</b>, <b>{root(roots[1])}</b></span>
        <span>Q: <b>{g === 0 ? '∞' : qFactor(W0, g).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`Gamma ${g}: ${REGIME_NAMES[kind]}.`} />
    </div>
  )
}
