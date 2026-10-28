import { useState } from 'react'
import { ramseyFisher } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Fisher information of the Ramsey readout.
 *
 * F(φ) = C² sin²φ / (1 − C² cos²φ) per shot. At C = 1 the curve is flat at 1:
 * every phase is equally good. For C < 1 it peaks at C² on the side of the
 * fringe (φ = 90°) and falls to 0 at the top and bottom, where the fringe is
 * flat.
 */

const W = 300
const H = 160
const PAD = 30
const sx = (phi) => PAD + (W - 2 * PAD) * (phi / Math.PI)
const sy = (f) => H - PAD - (H - 2 * PAD) * f

export default function LimFisher() {
  const [C, setC] = useState(0.8)
  const [phiDeg, setPhiDeg] = useState(45)
  const phi = (phiDeg * Math.PI) / 180
  const F = ramseyFisher(C, phi)
  const pts = Array.from({ length: 121 }, (_, i) => {
    const x = (Math.PI * i) / 120
    return `${sx(x).toFixed(1)},${sy(ramseyFisher(C, x)).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Contrast C</span>
          <input type="range" min="0.1" max="1" step="0.05" value={C} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Contrast C" aria-valuetext={C.toFixed(2)} />
          <b>{C.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Phase φ</span>
          <input type="range" min="0" max="180" step="5" value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))}
            aria-label="Phase phi" aria-valuetext={`${phiDeg} degrees`} />
          <b>{phiDeg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Fisher information against phase at contrast ${C.toFixed(2)}. At ${phiDeg} degrees F is ${F.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(1)} x2={W - PAD} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(1) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">F = 1 (C = 1)</text>
        <text x={PAD - 4} y={sy(0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        {[0, 90, 180].map((t) => (
          <text key={t} x={sx((t * Math.PI) / 180)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}°</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">phase φ</text>
        <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(phi)} cy={sy(F)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>F(φ) per shot: <b>{F.toFixed(3)}</b></span>
        <span>Best, C²: <b>{(C * C).toFixed(3)}</b> at 90°</span>
      </p>
      <SettledReadout text={`Contrast ${C.toFixed(2)}, phase ${phiDeg} degrees: Fisher information ${F.toFixed(3)} per shot.`} />
    </div>
  )
}
