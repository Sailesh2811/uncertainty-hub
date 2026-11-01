import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { rxP0 } from '../../../lib/programming/qasm.js'

/**
 * Fig. — one parameter, many circuits: P(0) after Rx(θ).
 *
 * The curve is cos²(θ/2) for θ from 0 to 2π. The four dots are the values
 * sweep.py prints (0, π/3, π/2 and π give 1, 0.75, 0.5 and 0). Drag θ: the
 * marker follows the curve, which is what binding a new value to the same
 * Parameter does, without building a new circuit.
 */

const W = 300
const H = 170
const PAD = 34
const TWO_PI = 2 * Math.PI
const sx = (t) => PAD + ((W - 2 * PAD) * t) / TWO_PI
const sy = (p) => H - PAD - (H - 2 * PAD) * p
const SWEEP = [0, Math.PI / 3, Math.PI / 2, Math.PI]
const TICKS = [[0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π'], [1.5 * Math.PI, '3π/2'], [TWO_PI, '2π']]

export default function QkSweep() {
  const [deg, setDeg] = useState(60)
  const theta = (deg * Math.PI) / 180
  const p = rxP0(theta)
  const path = Array.from({ length: 121 }, (_, i) => {
    const t = (TWO_PI * i) / 120
    return `${i ? 'L' : 'M'} ${sx(t).toFixed(1)} ${sy(rxP0(t)).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="360" step="5" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Rotation angle theta in degrees" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`P(0) after Rx at ${deg} degrees is ${p.toFixed(4)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(1)} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={PAD - 6} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {TICKS.map(([t, s]) => (
          <text key={s} x={sx(t)} y={H - PAD + 14} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{s}</text>
        ))}
        <text x={PAD + 4} y={sy(1) - 6} fontSize="10" fill="var(--text-muted)">P(0)</text>
        <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {SWEEP.map((t) => (
          <circle key={t} cx={sx(t)} cy={sy(rxP0(t))} r="3.5" fill="var(--ch-accent)" />
        ))}
        <line x1={sx(theta)} y1={sy(0)} x2={sx(theta)} y2={sy(p)} stroke="var(--signal)" strokeDasharray="3 3" />
        <circle cx={sx(theta)} cy={sy(p)} r="5.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>θ = <b>{theta.toFixed(4)}</b> rad</span>
        <span>P(0) = cos²(θ/2) = <b>{p.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Theta ${deg} degrees: P(0) is ${p.toFixed(4)}.`} />
    </div>
  )
}
