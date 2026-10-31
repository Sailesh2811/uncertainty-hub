import { useState } from 'react'
import { weakUpdate, coherenceFactor } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - one weak reading moves the state a little.
 *
 * The qubit starts in |+⟩ (the right of the circle) and the meter has spread
 * σ = 2. A reading x updates the state by Bayes' rule. The Kraus operator is
 * diagonal and positive, so a pure state stays pure: the point moves along
 * the circle, up for a positive reading and down for a negative one. The
 * dashed point is the average over all readings, which sits inside the
 * circle at coherence ½ exp(−1/8) = 0.441.
 */

const S = 140
const R = 54
const C = S / 2
const SIGMA = 2

export default function MtWeakUpdate() {
  const [x, setX] = useState(1)
  const u = weakUpdate(0.5, x, SIGMA)
  // On the x-z circle: z = 2p − 1, x-coordinate = 2√(p(1 − p)).
  const px = C + R * 2 * u.coherence
  const pz = C - R * u.z
  const avgX = C + R * coherenceFactor(SIGMA)
  const fx = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="reading x" value={x} min={-4} max={4} step={0.5} onChange={setX} aria="Meter reading x"
          show={(v) => (v < 0 ? `−${(-v).toFixed(1)}` : v.toFixed(1))} />
      </div>
      <svg viewBox={`0 0 ${S} ${S}`} style={svgStyle(10)} role="img"
        aria-label={`After reading ${x}, the probability of 0 is ${u.p0.toFixed(3)} and the state is still pure.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
        <text x={C} y={C - R - 5} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩</text>
        <text x={C} y={C + R + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|1⟩</text>
        <text x={C + R + 4} y={C + 3} fontSize="9" fill="var(--text-secondary)">|+⟩</text>
        <circle cx={avgX} cy={C} r="4" fill="none" stroke="var(--text-muted)" strokeDasharray="2 2" />
        <line x1={C} y1={C} x2={px} y2={pz} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={px} cy={pz} r="4" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>P(0) after: <b>{u.p0.toFixed(3)}</b></span>
        <span>⟨σz⟩: <b>{fx(u.z)}</b></span>
        <span>Coherence: <b>{u.coherence.toFixed(3)}</b></span>
        <span>Average coherence: <b>{(0.5 * coherenceFactor(SIGMA)).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Reading ${x}: P(0) ${u.p0.toFixed(3)}, coherence ${u.coherence.toFixed(3)}.`} />
    </div>
  )
}
