import { useState } from 'react'
import { correlator } from '../../../lib/quantum/bellInequality.js'
import { densityOf, PAIRS } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the correlation of Φ+ against a local model, as the angle between
 * the two measurement axes grows.
 *
 * The solid curve is E(Δ) = cos Δ, computed as Tr ρ(A ⊗ B) on Φ+. The dashed
 * line is a classical model in which the pair carries a hidden direction and
 * each side answers by which side of it its axis lies: E = 1 − 2|Δ|/180°.
 * The two agree at 0°, 90° and 180°. In between the quantum curve bulges
 * above the line, and the CHSH test is built to catch that bulge.
 */

const W = 280
const H = 170
const PAD = 30
const sx = (d) => PAD + ((W - 2 * PAD) * d) / 180
const sy = (v) => H / 2 - ((H - 2 * PAD) / 2) * v
const bell = densityOf(PAIRS['Φ+'])
const local = (d) => 1 - (2 * d) / 180
const quantum = (d) => correlator(bell, 0, d)
const curve = (f) => Array.from({ length: 61 }, (_, i) => i * 3).map((d) => `${sx(d)},${sy(f(d))}`).join(' ')

const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function BellCorrelator() {
  const [delta, setDelta] = useState(45)
  const q = quantum(delta)
  const c = local(delta)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Angle Δ</span>
          <input type="range" min="0" max="180" step="1" value={delta} onChange={(e) => setDelta(Number(e.target.value))}
            aria-label="Angle between the two axes" aria-valuetext={`${delta} degrees`} />
          <b>{delta}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`Correlation against angle. At ${delta} degrees Φ+ gives ${fmt(q)} and the local model ${fmt(c)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(1)} x2={PAD} y2={sy(-1)} stroke="var(--border)" />
        {[1, 0, -1].map((v) => (
          <text key={v} x={PAD - 5} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v < 0 ? '−1' : v}</text>
        ))}
        {[0, 45, 90, 135, 180].map((d) => (
          <text key={d} x={sx(d)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{d}°</text>
        ))}
        <polyline points={curve(local)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <polyline points={curve(quantum)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(delta)} y1={sy(q)} x2={sx(delta)} y2={sy(c)} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={sx(delta)} cy={sy(q)} r="4" fill="var(--ch-accent)" />
        <circle cx={sx(delta)} cy={sy(c)} r="4" fill="var(--text-secondary)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Φ+, cos Δ (solid): <b>{fmt(q)}</b></span>
        <span>Local model (dashed): <b>{fmt(c)}</b></span>
        <span>Gap: <b>{fmt(q - c)}</b></span>
      </p>
      <SettledReadout text={`At ${delta} degrees the entangled pair has correlation ${fmt(q)} and the local model ${fmt(c)}.`} />
    </div>
  )
}
