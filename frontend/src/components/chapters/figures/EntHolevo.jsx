import { useState } from 'react'
import { ketFromAngles, densityOf, holevo, accessibleTwoPure } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Holevo quantity, and what a measurement actually extracts.
 *
 * Alice sends |0⟩ or a second pure state an angle Δ away, with equal odds:
 * one bit of choice. The upper curve is the Holevo quantity χ, the ceiling on
 * what Bob can learn. The lower curve is the accessible information, what
 * the best measurement actually extracts (for two pure states, Helstrom's
 * measurement). Both reach 1 bit only when the states are orthogonal.
 */

const W = 280
const H = 160
const PAD = 30
const sx = (d) => PAD + ((W - 2 * PAD) * d) / 180
const sy = (v) => H - PAD - (H - 2 * PAD) * v
const rad = (d) => (d * Math.PI) / 180

const chiAt = (d) => holevo([
  { p: 0.5, rho: densityOf(ketFromAngles(0, 0)) },
  { p: 0.5, rho: densityOf(ketFromAngles(rad(d), 0)) },
])
const accAt = (d) => accessibleTwoPure(Math.cos(rad(d) / 2) ** 2)
const curve = (f) => Array.from({ length: 61 }, (_, i) => i * 3).map((d) => `${sx(d)},${sy(f(d))}`).join(' ')

export default function EntHolevo() {
  const [delta, setDelta] = useState(90)
  const chi = chiAt(delta)
  const acc = accAt(delta)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Angle Δ</span>
          <input type="range" min="0" max="180" step="1" value={delta} onChange={(e) => setDelta(Number(e.target.value))}
            aria-label="Angle between the two states" aria-valuetext={`${delta} degrees`} />
          <b>{delta}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`Holevo quantity and accessible information against the angle. At ${delta} degrees they are ${chi.toFixed(3)} and ${acc.toFixed(3)} bits.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 90, 180].map((d) => (
          <text key={d} x={sx(d)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{d}°</text>
        ))}
        {[0, 1].map((v) => (
          <text key={v} x={PAD - 5} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">angle Δ between the states</text>
        <line x1={PAD} y1={sy(1)} x2={W - PAD} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="2 3" />
        <polyline points={curve(chiAt)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <polyline points={curve(accAt)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx={sx(delta)} cy={sy(chi)} r="4" fill="var(--ch-accent)" />
        <circle cx={sx(delta)} cy={sy(acc)} r="4" fill="var(--text-secondary)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Choice H(X): <b>1 bit</b></span>
        <span>Holevo χ (solid): <b>{chi.toFixed(3)}</b></span>
        <span>Best measurement (dashed): <b>{acc.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`States ${delta} degrees apart: Holevo quantity ${chi.toFixed(3)} bits, best measurement extracts ${acc.toFixed(3)} bits.`} />
    </div>
  )
}
