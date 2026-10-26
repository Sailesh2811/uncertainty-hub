import { useState } from 'react'
import { optimalTwist } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the best one-axis twisting squeezing against N.
 *
 * For each N the twist μ is chosen to minimise ξ². On log axes the points
 * fall close to a line of slope −2/3, drawn through N = 100 for comparison.
 * Computed once, at import.
 */

const SIZES = [4, 10, 20, 50, 100, 200, 500, 1000]
const BEST = SIZES.map((N) => ({ N, ...optimalTwist(N) }))

const W = 300
const H = 160
const PAD = 32
const lx = (N) => PAD + ((W - 2 * PAD) * (Math.log10(N) - Math.log10(4))) / (3 - Math.log10(4))
const ly = (x) => PAD - 12 + ((H - 2 * PAD + 12) * -Math.log10(x)) / 2

export default function ProbeXiScaling() {
  const [i, setI] = useState(4)
  const pick = BEST[i]
  const ref = BEST[4]
  const guide = (N) => ref.xi2 * (N / ref.N) ** (-2 / 3)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Spins N</span>
          <input type="range" min="0" max={SIZES.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Number of spins N" aria-valuetext={String(pick.N)} />
          <b>{pick.N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Best squeezing against N on log axes. At N ${pick.N}, xi squared is ${pick.xi2.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 12} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[1, 0.1, 0.01].map((v) => (
          <text key={v} x={PAD - 4} y={ly(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[10, 100, 1000].map((N) => (
          <text key={N} x={lx(N)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{N}</text>
        ))}
        <line x1={lx(4)} y1={ly(guide(4))} x2={lx(1000)} y2={ly(guide(1000))} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={lx(1000)} y={ly(guide(1000)) - 6} fontSize="9" textAnchor="end" fill="var(--text-muted)">slope −2/3</text>
        {BEST.map((b, k) => (
          <circle key={b.N} cx={lx(b.N)} cy={ly(b.xi2)} r={k === i ? 5 : 3.5} fill={k === i ? 'var(--signal)' : 'var(--ch-accent)'} />
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">spins N (log); ξ² (log)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Best twist μ = <b>{pick.mu.toFixed(3)}</b></span>
        <span>ξ² = <b>{pick.xi2.toFixed(3)}</b> ({pick.dB.toFixed(1)} dB)</span>
      </p>
      <SettledReadout text={`N ${pick.N}: best twist ${pick.mu.toFixed(3)} gives xi squared ${pick.xi2.toFixed(3)}, ${pick.dB.toFixed(1)} decibels.`} />
    </div>
  )
}
