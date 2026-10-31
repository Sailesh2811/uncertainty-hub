import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { cardinalitySolve, basketNames, weight, CARD } from '../../../lib/optimisation/applications.js'
import { num, LAM_CHOICES } from './oaShared.js'

/**
 * Fig. - the cardinality QUBO's eight lowest baskets at a chosen penalty λ.
 *
 * Each bar is one basket's energy q xᵀΣx − μᵀx + λ(Σx − 2)², lowest at the
 * top. Accent bars hold exactly two assets; grey bars break the budget. At
 * λ = 0.01 a three-asset basket comes first, so the QUBO's own answer is one
 * you may not hold. From the threshold 0.0243 up, a valid basket is lowest.
 */

const W = 300
const ROW = 17
const PAD_L = 112
const PAD_R = 46
const TOP = 6
const SHOW = 8

export default function OaPenalty() {
  const [lam, setLam] = useState(0.01)
  const r = cardinalitySolve(lam)
  const order = [...r.E.keys()].sort((a, b) => r.E[a] - r.E[b]).slice(0, SHOW)
  const lo = Math.min(...order.map((k) => r.E[k]))
  const hi = Math.max(0, ...order.map((k) => r.E[k]))
  const sx = (e) => PAD_L + ((W - PAD_L - PAD_R) * (e - lo)) / (hi - lo || 1)
  const H = TOP + SHOW * ROW + 6
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Penalty" options={LAM_CHOICES} value={lam} onChange={setLam} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At penalty ${lam} the lowest basket is ${basketNames(r.best).join(' and ')}, which ${r.feasibleBest ? 'meets' : 'breaks'} the budget.`}>
        {order.map((k, i) => {
          const y = TOP + i * ROW
          const ok = weight(k) === CARD.B
          return (
            <g key={k}>
              <text x={PAD_L - 5} y={y + 11} fontSize="8.5" textAnchor="end" fill={ok ? 'var(--text-primary)' : 'var(--text-secondary)'}>{basketNames(k).join(' + ') || 'none'}</text>
              <rect x={PAD_L} y={y + 3} width={Math.max(2, W - PAD_R - sx(r.E[k]))} height={11}
                fill={ok ? 'var(--ch-accent)' : 'var(--text-secondary)'} fillOpacity={ok ? 0.85 : 0.45} />
              <text x={W - PAD_R + 4} y={y + 11} fontSize="8.5" fill="var(--text-secondary)">{num(r.E[k], 4)}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Lowest energy: <b>{basketNames(r.best).join(' + ')}</b>, {weight(r.best)} assets</span>
        <span>{r.feasibleBest ? 'Meets the budget' : 'Breaks the budget'}</span>
        <span>Smallest penalty that works: {num(r.minimalLam, 4)}</span>
      </p>
    </div>
  )
}
