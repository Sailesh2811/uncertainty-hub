import { useState } from 'react'
import { qfiTilted } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the quantum Fisher information of one qubit turning about z.
 *
 * A qubit with polar angle θ and Bloch length r, rotated by exp(−iφZ/2). The
 * phase moves only the part of the Bloch vector in the equator, of length
 * r sin θ, so F_Q = (r sin θ)². For a pure state (r = 1) this is
 * 4 Var(Z/2) = sin²θ. The drawing is the x-z slice of the Bloch sphere with
 * the equatorial part of the vector marked.
 */

const S = 200
const R = 76
const cx = S / 2
const cy = S / 2

export default function LimQfi() {
  const [thetaDeg, setThetaDeg] = useState(90)
  const [r, setR] = useState(1)
  const theta = (thetaDeg * Math.PI) / 180
  const F = qfiTilted(theta, r)
  const x = cx + R * r * Math.sin(theta)
  const y = cy - R * r * Math.cos(theta)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Tilt θ</span>
          <input type="range" min="0" max="180" step="5" value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))}
            aria-label="Tilt theta" aria-valuetext={`${thetaDeg} degrees`} />
          <b>{thetaDeg}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Bloch length r</span>
          <input type="range" min="0" max="1" step="0.05" value={r} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Bloch length r" aria-valuetext={r.toFixed(2)} />
          <b>{r.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${S} ${S}`} role="img" style={{ maxWidth: 240, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Bloch vector at tilt ${thetaDeg} degrees with length ${r.toFixed(2)}. Its equatorial part is ${(r * Math.sin(theta)).toFixed(2)} and the quantum Fisher information is ${F.toFixed(3)}.`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--border)" />
        <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="var(--border)" strokeDasharray="3 3" />
        <text x={cx} y={cy - R - 6} fontSize="10" textAnchor="middle" fill="var(--text-muted)">|0⟩</text>
        <text x={cx} y={cy + R + 14} fontSize="10" textAnchor="middle" fill="var(--text-muted)">|1⟩</text>
        <text x={cx + R + 4} y={cy + 4} fontSize="10" fill="var(--text-muted)">x</text>
        <line x1={cx} y1={cy} x2={x} y2={cy} stroke="var(--signal)" strokeWidth="4" opacity="0.8" />
        <line x1={x} y1={cy} x2={x} y2={y} stroke="var(--border-strong)" strokeDasharray="2 2" />
        <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={x} cy={y} r="4.5" fill="var(--ch-accent)" />
        <text x={cx + 4} y={cy + 16} fontSize="9" fill="var(--signal)">r sin θ</text>
      </svg>

      <p className="fig-dm-readout">
        <span>r sin θ: <b>{(r * Math.sin(theta)).toFixed(3)}</b></span>
        <span>F<sub>Q</sub> = (r sin θ)²: <b>{F.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Tilt ${thetaDeg} degrees, length ${r.toFixed(2)}: quantum Fisher information ${F.toFixed(3)}.`} />
    </div>
  )
}
