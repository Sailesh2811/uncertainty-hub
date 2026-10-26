import { useState } from 'react'
import { hhlCost, optimalCost, conjugateGradientCost } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three cost formulas side by side, constants dropped.
 *
 * HHL 2009: log₂N · s² · κ² / ε. The near-optimal quantum solvers (Costa et
 * al. 2022): log₂N · s · κ · ln(1/ε). Classical conjugate gradient for a
 * positive definite A: N · s · √κ · ln(1/ε). Sparsity s = 4, precision
 * ε = 0.01. The bars are on a log scale. Constants are dropped, so only the
 * growth, not the crossing point, should be read from them.
 */

const W = 290
const H = 120
const PAD = 8
const LABEL = 92
const MAXLOG = 17
const S = 4
const EPS = 0.01

const ROWS = [
  { k: 'HHL 2009', f: hhlCost, color: 'var(--ch-accent)' },
  { k: 'Near-optimal', f: optimalCost, color: 'var(--signal)' },
  { k: 'Conjugate gradient', f: conjugateGradientCost, color: 'var(--text-muted)' },
]

const sci = (v) => {
  const e = Math.floor(Math.log10(v))
  return `${(v / 10 ** e).toFixed(1)}e${e}`
}

export default function HhlCost() {
  const [logN, setLogN] = useState(20)
  const [lk, setLk] = useState(2)
  const kappa = 10 ** lk
  const args = { N: 2 ** logN, s: S, kappa, eps: EPS }
  const vals = ROWS.map((r) => ({ ...r, v: r.f(args) }))
  const bw = (v) => ((W - LABEL - PAD - 44) * Math.min(MAXLOG, Math.max(0, Math.log10(v)))) / MAXLOG

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>N = 2^</span>
          <input type="range" min="10" max="40" step="1" value={logN} onChange={(e) => setLogN(Number(e.target.value))}
            aria-label="Size N, power of two" aria-valuetext={`2 to the ${logN}`} />
          <b>{logN}</b>
        </label>
        <label className="fig-dm-slider">
          <span>κ = 10^</span>
          <input type="range" min="0" max="4" step="0.5" value={lk} onChange={(e) => setLk(Number(e.target.value))}
            aria-label="Condition number, power of ten" aria-valuetext={`kappa ${kappa.toFixed(0)}`} />
          <b>{lk}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 340, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Costs with constants dropped at N 2 to the ${logN}, kappa ${kappa.toFixed(0)}: ${vals.map((r) => `${r.k} ${sci(r.v)}`).join(', ')}.`}>
        {vals.map((r, i) => (
          <g key={r.k}>
            <text x={LABEL - 6} y={22 + i * 32} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{r.k}</text>
            <rect x={LABEL} y={10 + i * 32} width={bw(r.v)} height={18} fill={r.color} />
            <text x={LABEL + bw(r.v) + 4} y={23 + i * 32} fontSize="9" fill="var(--text-secondary)">{sci(r.v)}</text>
          </g>
        ))}
        <text x={W - PAD} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">log scale, constants dropped, s = 4, ε = 0.01</text>
      </svg>

      <p className="fig-dm-readout">
        {vals.map((r) => <span key={r.k}>{r.k}: <b>{sci(r.v)}</b></span>)}
      </p>
      <SettledReadout text={`N 2 to the ${logN}, kappa ${kappa.toFixed(0)}: ${vals.map((r) => `${r.k} ${sci(r.v)}`).join(', ')}.`} />
    </div>
  )
}
