import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { collisionProbability, collisionApprox, queriesForCollision } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - the birthday bound for Simon's problem.
 *
 * With n bits, k distinct random queries hold about k²/2 pairs, and each pair
 * collides (is some {x, x ⊕ s}) with chance about 1/2^n. The solid curve is
 * the exact chance of at least one collision, the dashed one the
 * approximation k²/2^(n+1), which is good while small and then overshoots.
 * The marked k is where the exact chance first reaches 1/2.
 */

const W = 300
const H = 160
const PAD = 30

export default function QueryBirthday() {
  const [n, setN] = useState(10)
  const kMax = Math.ceil(3 * 2 ** (n / 2))
  const [frac, setFrac] = useState(32 / (3 * 32))
  const k = Math.max(1, Math.round(frac * kMax))
  const sx = (x) => PAD + (W - 2 * PAD) * (x / kMax)
  const sy = (p) => H - PAD - (H - 2 * PAD) * Math.min(p, 1)
  const pts = []
  const apx = []
  for (let i = 0; i <= 60; i++) {
    const kk = Math.round((i / 60) * kMax)
    pts.push(`${sx(kk)},${sy(collisionProbability(n, kk))}`)
    const a = collisionApprox(n, kk)
    if (a <= 1.05) apx.push(`${sx(kk)},${sy(a)}`)
  }
  const exact = collisionProbability(n, k)
  const approx = collisionApprox(n, k)
  const half = queriesForCollision(n, 0.5)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Bits n</span>
          <input type="range" min="4" max="16" step="2" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Bits n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Queries k</span>
          <input type="range" min="0" max="1" step="0.01" value={frac} onChange={(e) => setFrac(Number(e.target.value))}
            aria-label="Queries k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Chance of a collision against queries for n ${n}. At k ${k}, exact ${exact.toFixed(3)}, approximation ${approx.toFixed(3)}. Half a chance needs ${half} queries.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0.5)} x2={W - PAD} y2={sy(0.5)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={PAD - 4} y={sy(0.5) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">½</text>
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <line x1={sx(half)} y1={PAD} x2={sx(half)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sx(half)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{half}</text>
        <polyline points={apx.join(' ')} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <polyline points={pts.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(k)} cy={sy(exact)} r="4.5" fill="var(--ch-accent)" />
        <text x={W - PAD} y={H - PAD + 13} fontSize="9" textAnchor="end" fill="var(--text-muted)">{kMax}</text>
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">queries k</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Exact: <b>{exact.toFixed(3)}</b></span>
        <span>k²/2<sup>n+1</sup>: <b>{approx.toFixed(3)}</b></span>
        <span>Half a chance at k = <b>{half}</b></span>
      </p>
      <SettledReadout text={`n ${n}, k ${k}: collision chance ${exact.toFixed(3)}, approximation ${approx.toFixed(3)}. Half a chance needs ${half} queries.`} />
    </div>
  )
}
