import { useState } from 'react'
import { copiesDistance } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - more copies make two pure states easier to tell apart.
 *
 * Two pure states with squared overlap F. With n copies of each, the copies
 * are again two pure states, with overlap Fⁿ, so the best single guess
 * succeeds with ½(1 + √(1 − Fⁿ)). The curve plots that for n = 1 to 20 and the
 * marked point is the chosen n.
 */

const W = 280
const H = 160
const PAD = 30
const N = 20
const sx = (n) => PAD + ((W - 2 * PAD) * (n - 1)) / (N - 1)
const sy = (v) => H - PAD - (H - 2 * PAD) * ((v - 0.5) / 0.5)
const success = (F, n) => 0.5 * (1 + copiesDistance(F, n))

export default function DistCopies() {
  const [F, setF] = useState(0.5)
  const [n, setN] = useState(1)
  const points = Array.from({ length: N }, (_, i) => i + 1).map((k) => `${sx(k)},${sy(success(F, k))}`).join(' ')
  const need = Array.from({ length: 2000 }, (_, i) => i + 1).find((k) => success(F, k) >= 0.99)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Overlap F</span>
          <input type="range" min="0" max="0.99" step="0.01" value={F} onChange={(e) => setF(Number(e.target.value))}
            aria-label="Squared overlap F" aria-valuetext={F.toFixed(2)} />
          <b>{F.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Copies n</span>
          <input type="range" min="1" max={N} step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of copies n" aria-valuetext={`${n}`} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`Best success against the number of copies. With ${n} copies it is ${success(F, n).toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 5} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={PAD - 5} y={sy(0.5) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0.5</text>
        {[1, 10, 20].map((k) => (
          <text key={k} x={sx(k)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">copies n</text>
        <polyline points={points} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(n)} cy={sy(success(F, n))} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>D for n copies: <b>{copiesDistance(F, n).toFixed(3)}</b></span>
        <span>Best success: <b>{success(F, n).toFixed(3)}</b></span>
        <span>Copies for 99%: <b>{need ?? 'more than 2000'}</b></span>
      </p>
      <SettledReadout text={`Overlap ${F.toFixed(2)}, ${n} copies: best success ${success(F, n).toFixed(3)}. ${need ? `${need} copies reach 99 percent.` : ''}`} />
    </div>
  )
}
