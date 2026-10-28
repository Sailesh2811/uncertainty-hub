import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { queriesForCollision, simonExpectedRuns } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - the separation as n grows, on a log scale.
 *
 * Two query counts for Simon's problem against n: the exact expected number
 * of quantum runs (below n + 0.61), and the number of classical random
 * queries that first gives a collision chance of 1/2 (about 1.18 × 2^(n/2)).
 * On a log axis the first is nearly flat and the second a straight line.
 */

const W = 300
const H = 170
const PAD = 34
const NMIN = 2
const NMAX = 32
const YMAX = 6 // 10^6

let table = null
function rows() {
  if (!table) {
    table = []
    for (let n = NMIN; n <= NMAX; n++) table.push({ n, q: simonExpectedRuns(n), c: queriesForCollision(n, 0.5) })
  }
  return table
}

const sx = (n) => PAD + (W - 2 * PAD) * ((n - NMIN) / (NMAX - NMIN))
const sy = (v) => H - PAD - (H - 2 * PAD) * (Math.log10(Math.max(v, 1)) / YMAX)
const fmt = (v) => Math.round(v).toLocaleString('en-GB')

export default function QueryScaling() {
  const [n, setN] = useState(20)
  const data = rows()
  const r = data.find((d) => d.n === n)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Bits n</span>
          <input type="range" min={NMIN} max={NMAX} step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Bits n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Queries against n on a log scale. At n ${n}, quantum ${r.q.toFixed(1)} expected, classical ${fmt(r.c)} for half a chance.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 2, 4, 6].map((e) => (
          <g key={e}>
            <line x1={PAD} y1={sy(10 ** e)} x2={W - PAD} y2={sy(10 ** e)} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={PAD - 4} y={sy(10 ** e) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{e === 0 ? '1' : `10${'⁰¹²³⁴⁵⁶'[e]}`}</text>
          </g>
        ))}
        {[2, 12, 22, 32].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">bits n</text>
        <polyline points={data.map((d) => `${sx(d.n)},${sy(d.c)}`).join(' ')} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
        <polyline points={data.map((d) => `${sx(d.n)},${sy(d.q)}`).join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(n)} y1={PAD} x2={sx(n)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <circle cx={sx(n)} cy={sy(r.c)} r="4" fill="var(--text-secondary)" />
        <circle cx={sx(n)} cy={sy(r.q)} r="4" fill="var(--ch-accent)" />
        <text x={W - PAD} y={sy(r.q) - 6} fontSize="9" textAnchor="end" fill="var(--ch-accent-text)">quantum</text>
        <text x={sx(28)} y={sy(queriesForCollision(28, 0.5)) - 8} fontSize="9" textAnchor="end" fill="var(--text-secondary)">classical</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Quantum, expected: <b>{r.q.toFixed(3)}</b></span>
        <span>Classical, half a chance: <b>{fmt(r.c)}</b></span>
      </p>
      <SettledReadout text={`n ${n}: quantum ${r.q.toFixed(3)} expected queries, classical ${fmt(r.c)} for half a chance.`} />
    </div>
  )
}
