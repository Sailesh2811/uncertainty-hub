import { useState } from 'react'
import { machZehnder, applyGate, blochVector } from '../../../lib/quantum/photonics.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a Mach-Zehnder interferometer as a one-qubit gate.
 *
 * A dual-rail qubit is one photon in mode 0 (|0⟩) or mode 1 (|1⟩). Two
 * 50:50 splitters with a phase φ between them send |0⟩ to the Bloch vector
 * (0, sin φ, −cos φ); the top detector fires with probability sin²(φ/2).
 * The circle is the y-z plane of the Bloch sphere.
 */

export default function PhotDualRail() {
  const [phiDeg, setPhiDeg] = useState(90)
  const phi = (phiDeg * Math.PI) / 180
  const b = blochVector(applyGate(machZehnder(phi), [[1, 0], [0, 0]]))
  const p0 = (1 + b.z) / 2
  const r = 48
  const cx = 230
  const cy = 75

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Phase φ</span>
          <input type="range" min="0" max="360" step="5" value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))}
            aria-label="Mach-Zehnder phase phi" aria-valuetext={`${phiDeg} degrees`} />
          <b>{phiDeg}°</b>
        </label>
      </div>

      <svg viewBox="0 0 300 150" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Mach-Zehnder with phase ${phiDeg} degrees. Output probability of mode 0 is ${p0.toFixed(2)}.`}>
        <line x1="10" y1="45" x2="150" y2="45" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1="10" y1="105" x2="150" y2="105" stroke="var(--border)" strokeWidth="2" />
        <text x="10" y="38" fontSize="9" fill="var(--text-secondary)">mode 0, |0⟩</text>
        <text x="10" y="122" fontSize="9" fill="var(--text-muted)">mode 1, |1⟩</text>
        {[40, 120].map((x) => (
          <rect key={x} x={x} y="40" width="14" height="70" fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        ))}
        <rect x="74" y="94" width="22" height="22" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
        <text x="85" y="109" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">φ</text>
        <text x="47" y="34" fontSize="8" textAnchor="middle" fill="var(--text-muted)">50:50</text>
        <text x="127" y="34" fontSize="8" textAnchor="middle" fill="var(--text-muted)">50:50</text>
        <circle cx="160" cy="45" r="6" fill="var(--signal)" opacity={0.15 + 0.85 * p0} />
        <circle cx="160" cy="105" r="6" fill="var(--signal)" opacity={0.15 + 0.85 * (1 - p0)} />

        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" />
        <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="var(--border)" strokeDasharray="2 3" />
        <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={cx} y={cy - r - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">|0⟩</text>
        <text x={cx} y={cy + r + 10} fontSize="8" textAnchor="middle" fill="var(--text-muted)">|1⟩</text>
        <text x={cx + r + 4} y={cy + 3} fontSize="8" fill="var(--text-muted)">+y</text>
        <line x1={cx} y1={cy} x2={cx + r * b.y} y2={cy - r * b.z} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={cx + r * b.y} cy={cy - r * b.z} r="3.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Bloch (x, y, z): <b>({b.x.toFixed(2)}, {b.y.toFixed(2)}, {b.z.toFixed(2)})</b></span>
        <span>P(mode 0) = sin²(φ/2): <b>{p0.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Phase ${phiDeg} degrees: probability of mode 0 is ${p0.toFixed(2)}.`} />
    </div>
  )
}
