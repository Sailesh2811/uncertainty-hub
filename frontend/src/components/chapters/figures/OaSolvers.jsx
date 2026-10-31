import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { shotsFor } from '../../../lib/optimisation/applications.js'
import { num, LAM_CHOICES, solverRows } from './oaShared.js'

/**
 * Fig. - the chance one sample is the optimal basket, solver by solver.
 *
 * Five assets, hold two, penalty λ. Rows: a valid basket picked at random
 * (1 in 10), one simulated annealing run, and QAOA at depth 1 and 2 with
 * the X mixer (budget kept by the penalty) and the XY mixer (budget kept by
 * construction). The number after each bar is how many samples it takes to
 * see the optimum at least once with 99% confidence. The last column is the
 * approximation ratio, which rises with λ even when the chance does not.
 */

const W = 300
const ROW = 19
const PAD_L = 92
const PAD_R = 70
const TOP = 6

export default function OaSolvers() {
  const [lam, setLam] = useState(0.1)
  const rows = solverRows(lam)
  const top = Math.max(0.4, ...rows.map((r) => r.p))
  const sx = (v) => PAD_L + ((W - PAD_L - PAD_R) * v) / top
  const H = TOP + rows.length * ROW + 6
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Penalty" options={LAM_CHOICES} value={lam} onChange={setLam} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Chance of the optimal basket per sample at penalty ${lam}: ${rows.map((r) => `${r.label} ${num(r.p, 3)}`).join('; ')}.`}>
        {rows.map((r, i) => {
          const y = TOP + i * ROW
          return (
            <g key={r.label}>
              <text x={PAD_L - 5} y={y + 12} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
              <rect x={PAD_L} y={y + 4} width={Math.max(1.5, sx(r.p) - PAD_L)} height={11}
                fill={r.quantum ? 'var(--signal)' : 'var(--ch-accent)'} fillOpacity="0.85" />
              <text x={sx(r.p) + 4} y={y + 12} fontSize="8.5" fill="var(--text-primary)">{num(r.p, 3)}</text>
              <text x={W - 4} y={y + 12} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">
                {Number.isFinite(shotsFor(r.p)) ? `${shotsFor(r.p)} for 99%` : 'never'}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        {rows.filter((r) => r.ratio != null).map((r) => (
          <span key={r.label}>{r.label} ratio {num(r.ratio, 3)}</span>
        ))}
      </p>
    </div>
  )
}
