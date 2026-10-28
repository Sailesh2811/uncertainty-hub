import { useState } from 'react'
import { detuningHz, ramseyPhase } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a field becomes a phase.
 *
 * The Bloch sphere seen from above the north pole: the equator is the circle,
 * and a state |0⟩ + e^{iφ}|1⟩ is an arrow at angle φ from +x. A field B shifts
 * the spin's frequency by δ = γB, and in a wait τ the arrow turns by
 * φ = 2πδτ. The trail shows the turn; whole turns are counted.
 */

const S = 200
const C = S / 2
const R = 72

export default function RamseyPrecession() {
  const [bUt, setB] = useState(10)
  const [tauUs, setTau] = useState(1)
  const delta = detuningHz(bUt * 1e-6)
  const phi = ramseyPhase(delta, tauUs * 1e-6)
  const turns = phi / (2 * Math.PI)
  const wrapped = phi % (2 * Math.PI)
  const tip = [C + R * Math.cos(wrapped), C - R * Math.sin(wrapped)]
  const steps = Math.max(2, Math.ceil(Math.min(phi, 2 * Math.PI) / 0.05))
  const trail = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (Math.min(phi, 2 * Math.PI) * i) / steps
    return `${C + (R + 10) * Math.cos(a)},${C - (R + 10) * Math.sin(a)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Field B</span>
          <input type="range" min="0" max="20" step="0.5" value={bUt} onChange={(e) => setB(Number(e.target.value))}
            aria-label="Field B in microtesla" aria-valuetext={`${bUt} microtesla`} />
          <b>{bUt.toFixed(1)} µT</b>
        </label>
        <label className="fig-dm-slider">
          <span>Wait τ</span>
          <input type="range" min="0" max="4" step="0.05" value={tauUs} onChange={(e) => setTau(Number(e.target.value))}
            aria-label="Wait tau in microseconds" aria-valuetext={`${tauUs} microseconds`} />
          <b>{tauUs.toFixed(2)} µs</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${S} ${S}`} role="img" style={{ maxWidth: '14rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Equator seen from above. The arrow has turned ${phi.toFixed(3)} radians from x.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
        <line x1={C - R - 14} y1={C} x2={C + R + 14} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C - R - 14} x2={C} y2={C + R + 14} stroke="var(--border)" />
        <text x={C + R + 16} y={C + 4} fontSize="10" fill="var(--text-muted)">x</text>
        <text x={C - 3} y={C - R - 17} fontSize="10" fill="var(--text-muted)">y</text>
        {phi > 0 && <polyline points={trail} fill="none" stroke="var(--signal)" strokeWidth="1.5" strokeDasharray="3 3" />}
        <line x1={C} y1={C} x2={tip[0]} y2={tip[1]} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={tip[0]} cy={tip[1]} r="4.5" fill="var(--ch-accent)" />
        <text x={C} y={S - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">equator, seen from |0⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>δ = γB: <b>{(delta / 1e3).toFixed(1)} kHz</b></span>
        <span>φ = 2πδτ: <b>{phi.toFixed(3)} rad</b></span>
        <span>Turns δτ: <b>{turns.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Field ${bUt} microtesla, wait ${tauUs} microseconds: phase ${phi.toFixed(3)} radians, ${turns.toFixed(3)} turns.`} />
    </div>
  )
}
