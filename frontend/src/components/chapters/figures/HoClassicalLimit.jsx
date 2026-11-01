import { useState } from 'react'
import { classicalDensity, density, turningPoint } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, signed, svgStyle } from './deShared.js'

/**
 * Fig. - |ψ_n|² against the classical probability density at the same
 * energy, 1/(π√(A² − ξ²)) with A = √(2n + 1).
 *
 * At n = 0 they look nothing alike: the quantum density peaks in the middle,
 * the classical one at the ends. As n grows the quantum density wiggles
 * around the classical curve, and an average over a few wiggles matches it.
 */

const W = 280
const H = 160
const L = 7.5
const TOPY = 0.6
const s = scales({ W, H, x0: -L, x1: L, y0: 0, y1: TOPY })

export default function HoClassicalLimit() {
  const [n, setN] = useState(0)
  const A = turningPoint(n)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>n</span>
          <input type="range" min="0" max="25" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Level n for the classical comparison" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Level ${n}: quantum and classical probability densities, turning points at plus and minus ${A.toFixed(2)}.`}>
        <Axes s={s} xTicks={[-6, -3, 0, 3, 6]} yTicks={[0, 0.2, 0.4, 0.6]} fmtX={(t) => signed(t)} fmtY={(t) => t.toFixed(1)} xLabel="ξ" yLabel="density" />
        <path d={path((x) => classicalDensity(A, x), -A + 1e-3, A - 1e-3, s.sx, s.sy, 300, 0, TOPY)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" strokeWidth="1.5" />
        <path d={path((x) => density(n, x), -L, L, s.sx, s.sy, 600, 0, TOPY)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
      </svg>

      <p className="fig-dm-readout">
        <span>Turning points: <b>±{A.toFixed(2)}</b></span>
        <span>Quantum at ξ = 0: <b>{density(n, 0).toFixed(3)}</b></span>
        <span>Classical at ξ = 0: <b>{classicalDensity(A, 0).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Level ${n}: quantum density at the centre ${density(n, 0).toFixed(3)}, classical ${classicalDensity(A, 0).toFixed(3)}.`} />
    </div>
  )
}
