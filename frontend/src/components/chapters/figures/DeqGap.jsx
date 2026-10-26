import { useState } from 'react'
import { costQsvt, costBakshiTang, costPreviousClassical } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the polynomial gap that remains after dequantization.
 *
 * Bars are log10 of operation counts, constants and log factors dropped, for
 * applying a degree-d polynomial of a rank-k matrix: quantum singular value
 * transformation d √k / ε (after loading the data), the classical algorithm of
 * Bakshi and Tang (2024) d¹¹ k² / ε², and the previous classical bound they
 * quote, d²² k³ / ε⁶. All three are independent of the matrix size.
 */

const ROWS = [
  { id: 'q', label: 'Quantum, d√k/ε', f: costQsvt, color: 'var(--signal)' },
  { id: 'bt', label: 'Classical 2024, d¹¹k²/ε²', f: costBakshiTang, color: 'var(--ch-accent)' },
  { id: 'prev', label: 'Classical before, d²²k³/ε⁶', f: costPreviousClassical, color: 'var(--border-strong)' },
]
const MAXLOG = 50

export default function DeqGap() {
  const [d, setD] = useState(10)
  const [k, setK] = useState(10)
  const [eps, setEps] = useState(0.1)
  const p = { d, k, eps }
  const vals = ROWS.map((r) => r.f(p))
  const gap = vals[1] - vals[0]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Degree d</span>
          <input type="range" min="1" max="30" step="1" value={d} onChange={(e) => setD(Number(e.target.value))} aria-label="Degree d" aria-valuetext={String(d)} />
          <b>{d}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Rank k</span>
          <input type="range" min="1" max="30" step="1" value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="Rank k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Precision ε">
          {[0.5, 0.1, 0.01].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${v === eps ? ' is-on' : ''}`} aria-pressed={v === eps} onClick={() => setEps(v)}>
              ε = {v}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 320 120" role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Degree ${d}, rank ${k}, precision ${eps}: quantum 10 to the ${vals[0].toFixed(1)}, classical 10 to the ${vals[1].toFixed(1)}, previous classical 10 to the ${vals[2].toFixed(1)}.`}>
        {ROWS.map((r, i) => {
          const w = (200 * Math.max(0, Math.min(vals[i], MAXLOG))) / MAXLOG
          const y = 12 + i * 34
          return (
            <g key={r.id}>
              <text x={0} y={y + 8} fontSize="9" fill="var(--text-secondary)">{r.label}</text>
              <rect x={0} y={y + 12} width={Math.max(1, w)} height={12} fill={r.color} />
              <text x={w + 4} y={y + 22} fontSize="9" fill="var(--text-muted)">10<tspan baselineShift="super" fontSize="6">{vals[i].toFixed(1)}</tspan></text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Classical 2024 over quantum: <b>10<sup>{gap.toFixed(1)}</sup></b></span>
      </p>
      <SettledReadout text={`Degree ${d}, rank ${k}, precision ${eps}. Classical exceeds quantum by 10 to the ${gap.toFixed(1)}.`} />
    </div>
  )
}
