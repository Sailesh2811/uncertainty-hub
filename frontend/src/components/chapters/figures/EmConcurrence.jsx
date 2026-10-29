import { useState } from 'react'
import { dampedHalf, concurrence, eofFromC, chshMax } from '../../../lib/info/entanglementMeasures.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle, path } from './deShared.js'

/**
 * Fig. - concurrence and entanglement of formation.
 *
 * The curve is E_F = h((1 + √(1 − C²))/2) against the concurrence C: it
 * rises from 0 to 1 and bends below the diagonal. The dot is Φ+ after
 * amplitude damping of strength p on qubit A, whose concurrence is √(1 − p).
 */

const W = 260
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })
const curve = path(eofFromC, 0, 1, s.sx, s.sy, 120)

export default function EmConcurrence() {
  const [p, setP] = useState(0.36)
  const rho = dampedHalf(p)
  const C = concurrence(rho)
  const E = eofFromC(C)
  const S = chshMax(rho)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Damping p</span>
          <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Amplitude damping strength on qubit A" aria-valuetext={p.toFixed(2)} />
          <b>{p.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Entanglement of formation against concurrence. Damping ${p.toFixed(2)} gives concurrence ${C.toFixed(3)} and entanglement of formation ${E.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="C" yLabel="EF (ebits)" />
        <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(1)} y2={s.sy(1)} stroke="var(--border)" strokeDasharray="3 3" />
        <path d={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(C)} cy={s.sy(E)} r="4.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>C = √(1 − p): <b>{C.toFixed(3)}</b></span>
        <span>EF: <b>{E.toFixed(3)} ebits</b></span>
        <span>Largest CHSH S: <b>{S.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Damping ${p.toFixed(2)}: concurrence ${C.toFixed(3)}, entanglement of formation ${E.toFixed(3)} ebits.`} />
    </div>
  )
}
