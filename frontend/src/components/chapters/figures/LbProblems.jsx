import { useState } from 'react'
import { problemScalings } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three problems, classical against quantum, at size N.
 *
 * Search (N against √N), collision (√N against N^(1/3)) and element
 * distinctness (N against N^(2/3)), constants dropped, on a log scale. Each
 * quantum count is matched by a lower bound, so none of these gaps can be
 * widened by a cleverer algorithm in the query model.
 */

const W = 300
const H = 150
const L = 84
const R = 14
const ROWS = [
  { k: 'search', label: 'Search' },
  { k: 'collision', label: 'Collision' },
  { k: 'distinctness', label: 'Distinctness' },
]
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
/* A power of ten as text: SVG and aria strings are not typeset, so a caret would show. */
const pow10 = (e) => `10${String(e).split('').map((c) => SUP[c]).join('')}`
const fmt = (v) => {
  if (v < 1e5) return Math.round(v).toLocaleString('en-GB')
  const [m, e] = v.toExponential(1).split('e+')
  return m === '1.0' ? pow10(e) : `${m} × ${pow10(e)}`
}

export default function LbProblems() {
  const [e, setE] = useState(6)
  const N = 10 ** e
  const s = problemScalings(N)
  const x = (v) => L + (W - L - R) * (Math.log10(v) / 12)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>N = 10<sup>e</sup></span>
          <input type="range" min="3" max="12" step="1" value={e} onChange={(ev) => setE(Number(ev.target.value))}
            aria-label="Exponent e" aria-valuetext={`N 10 to the ${e}`} />
          <b>{e}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N 10 to the ${e}. Search ${fmt(s.search.classical)} against ${fmt(s.search.quantum)}, collision ${fmt(s.collision.classical)} against ${fmt(s.collision.quantum)}, distinctness ${fmt(s.distinctness.classical)} against ${fmt(s.distinctness.quantum)}.`}>
        {ROWS.map((r, i) => (
          <g key={r.k}>
            <text x={L - 6} y={26 + i * 40} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
            <rect x={L} y={12 + i * 40} width={x(s[r.k].classical) - L} height="11" rx="2" fill="var(--border-strong)" />
            <rect x={L} y={25 + i * 40} width={Math.max(2, x(s[r.k].quantum) - L)} height="11" rx="2" fill="var(--ch-accent)" />
          </g>
        ))}
        <line x1={L} y1={H - 20} x2={W - R} y2={H - 20} stroke="var(--border)" />
        {[0, 4, 8, 12].map((t) => (
          <text key={t} x={x(10 ** t)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t === 0 ? '1' : pow10(t)}</text>
        ))}
      </svg>
      <p className="fig-dm-readout">
        {ROWS.map((r) => (
          <span key={r.k}>{r.label}: <b>{fmt(s[r.k].classical)}</b> against <b>{fmt(s[r.k].quantum)}</b></span>
        ))}
      </p>
      <SettledReadout text={`N 10 to the ${e}: search ${fmt(s.search.quantum)}, collision ${fmt(s.collision.quantum)}, distinctness ${fmt(s.distinctness.quantum)} quantum queries.`} />
    </div>
  )
}
