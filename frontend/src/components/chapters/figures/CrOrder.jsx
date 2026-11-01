import { useState } from 'react'
import { chain1D, neighbourSpread, expectedSpread } from '../../../lib/solid/crystal.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { fix } from './crShared.js'

/**
 * Fig. - order in a crystal and in a glass, in one dimension. Each row is a
 * chain of atoms joined by bonds of length a + δ. In the crystal δ = 0; in
 * the model glass δ is random with spread σ. Near neighbours stay at about a
 * in both, but in the glass the far neighbours drift: the spread of the
 * n-th neighbour grows as σ√n.
 */

const SIGMAS = [
  { value: 0, label: 'Crystal, σ = 0' },
  { value: 0.05, label: 'Glass, σ = 0.05a' },
  { value: 0.1, label: 'Glass, σ = 0.1a' },
]
const N = 13
const W = 300
const H = 112

export default function CrOrder() {
  const [sigma, setSigma] = useState(0.05)
  const rows = [1, 2, 3, 4, 5].map((s) => chain1D(N, 1, sigma, s))
  const sx = (x) => 14 + x * 21.5
  const one = neighbourSpread(1, 1, sigma)
  const ten = neighbourSpread(10, 1, sigma)

  return (
    <div className="fig-dm-panel">
      <Chips label="Bond spread" options={SIGMAS} value={sigma} onChange={setSigma} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Five chains of ${N} atoms with bond spread ${sigma}. The tenth neighbour spreads by ${fix(ten.sd, 3)} lattice constants.`}>
        {[0, 1, 10].map((n) => (
          <line key={n} x1={sx(n)} y1="4" x2={sx(n)} y2={H - 14} stroke={n === 10 ? 'var(--signal)' : 'var(--border-strong)'} strokeDasharray="3 3" />
        ))}
        {rows.map((x, r) => (
          <g key={r}>
            <line x1={sx(0)} y1={14 + r * 19} x2={sx(x[N - 1])} y2={14 + r * 19} stroke="var(--border)" />
            {x.map((v, i) => (
              <circle key={i} cx={sx(v)} cy={14 + r * 19} r="4" fill={i === 10 ? 'var(--signal)' : 'var(--ch-accent)'} />
            ))}
          </g>
        ))}
        <text x={sx(0)} y={H - 3} fontSize="8" textAnchor="middle" fill="var(--text-muted)">0</text>
        <text x={sx(1)} y={H - 3} fontSize="8" textAnchor="middle" fill="var(--text-muted)">a</text>
        <text x={sx(10)} y={H - 3} fontSize="8" textAnchor="middle" fill="var(--signal)">10a</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Spread of the 1st neighbour: <b>{fix(one.sd, 3)}a</b></span>
        <span>Spread of the 10th neighbour: <b>{fix(ten.sd, 3)}a</b></span>
        <span>σ√10: <b>{fix(expectedSpread(10, sigma), 3)}a</b></span>
      </p>
      <SettledReadout text={`Bond spread ${sigma}: first neighbour spread ${fix(one.sd, 3)}, tenth ${fix(ten.sd, 3)}.`} />
    </div>
  )
}
