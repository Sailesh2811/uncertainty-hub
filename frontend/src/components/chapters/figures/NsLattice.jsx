import { useState } from 'react'
import { sieveLog2, betaFor, AES_GATES_LOG2 } from '../../../lib/pqc/standards.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - the cost of the best known lattice attack against the block size
 * it needs, classically (2^(0.292 β)) and with a quantum search inside the
 * sieve (2^(0.265 β)), as log2 of the operation count. The horizontal lines
 * are NIST's estimates for breaking AES-128, AES-192 and AES-256 by key
 * search: the bars for categories 1, 3 and 5.
 */

const W = 300
const H = 170

export default function NsLattice() {
  const [beta, setBeta] = useState(500)
  const s = scales({ W, H, padL: 34, x0: 300, x1: 1000, y0: 80, y1: 300 })
  const c = sieveLog2(beta)
  const q = sieveLog2(beta, 'quantum')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Block size β" value={beta} min={300} max={1000} step={10} onChange={setBeta} aria="Block size beta" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At block size ${beta} the attack costs about 2 to the ${c.toFixed(0)} operations classically and 2 to the ${q.toFixed(0)} with quantum search.`}>
        <Axes s={s} xTicks={[300, 500, 700, 900]} yTicks={[100, 150, 200, 250, 300]} xLabel="block size β" yLabel="log2 of cost" />
        {[1, 3, 5].map((cat) => (
          <g key={cat}>
            <line x1={s.left} y1={s.sy(AES_GATES_LOG2[cat])} x2={s.right} y2={s.sy(AES_GATES_LOG2[cat])} stroke="var(--border-strong)" strokeDasharray="3 3" />
            <text x={s.right - 2} y={s.sy(AES_GATES_LOG2[cat]) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">category {cat}</text>
          </g>
        ))}
        <line x1={s.sx(300)} y1={s.sy(sieveLog2(300))} x2={s.sx(1000)} y2={s.sy(sieveLog2(1000))} stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(300)} y1={s.sy(sieveLog2(300, 'quantum'))} x2={s.sx(1000)} y2={s.sy(sieveLog2(1000, 'quantum'))} stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1={s.sx(beta)} y1={s.top} x2={s.sx(beta)} y2={s.bottom} stroke="var(--border-strong)" />
        <circle cx={s.sx(beta)} cy={s.sy(c)} r="3" fill="var(--ch-accent)" />
        <circle cx={s.sx(beta)} cy={s.sy(q)} r="3" fill="var(--text-secondary)" />
        <text x={s.left + 4} y={s.top + 18} fontSize="8" fill="var(--ch-accent)">classical sieving</text>
        <text x={s.left + 4} y={s.top + 29} fontSize="8" fill="var(--text-secondary)">quantum sieving (dashed)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Classical: <b>2<sup>{c.toFixed(0)}</sup></b></span>
        <span>Quantum: <b>2<sup>{q.toFixed(0)}</sup></b></span>
        <span>Block size for category 1: <b>{betaFor(AES_GATES_LOG2[1]).toFixed(0)}</b> classical, <b>{betaFor(AES_GATES_LOG2[1], 'quantum').toFixed(0)}</b> quantum</span>
      </p>
    </div>
  )
}
