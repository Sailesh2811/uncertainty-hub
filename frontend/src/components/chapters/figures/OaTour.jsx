import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { cities, distances, tspExact, twoOptRuns } from '../../../lib/optimisation/applications.js'
import { num, CITY_CHOICES, SEED_CHOICES } from './oaShared.js'

/**
 * Fig. - a small travelling salesman instance and its shortest tour.
 *
 * Cities are placed in a 10 × 10 square by a seeded generator. The accent
 * loop is the shortest tour, found by checking every one. The readout adds
 * the longest tour, the number of distinct tours, and how many of 20 random
 * starting tours the 2-opt heuristic improved all the way to the optimum.
 */

const W = 220
const PAD = 14
const sc = (v) => PAD + ((W - 2 * PAD) * v) / 10

export default function OaTour() {
  const [n, setN] = useState(5)
  const [seed, setSeed] = useState(1)
  const P = cities(n, seed)
  const D = distances(P)
  const ex = tspExact(D)
  const runs = twoOptRuns(D, 20, 1)
  const hits = runs.filter((L) => Math.abs(L - ex.length) < 1e-9).length
  const pts = ex.tour.map((c) => `${sc(P[c][0])},${W - sc(P[c][1])}`).join(' ')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cities" options={CITY_CHOICES} value={n} onChange={setN} />
        <Chips label="Seed" options={SEED_CHOICES} value={seed} onChange={setSeed} />
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(16)} role="img"
        aria-label={`${n} cities, seed ${seed}: the shortest tour has length ${num(ex.length)}.`}>
        <rect x={PAD} y={PAD} width={W - 2 * PAD} height={W - 2 * PAD} fill="none" stroke="var(--border)" />
        <polygon points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {P.map(([x, y], i) => (
          <g key={i}>
            <circle cx={sc(x)} cy={W - sc(y)} r="4.5" fill="var(--text-primary)" />
            <text x={sc(x) + 6} y={W - sc(y) - 5} fontSize="9" fill="var(--text-secondary)">{i}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Shortest: <b>{num(ex.length)}</b> (tour {ex.tour.join('')})</span>
        <span>Longest: {num(ex.worst)}</span>
        <span>Distinct tours: {ex.distinct}</span>
        <span>2-opt from 20 random starts reached the optimum <b>{hits}</b> times</span>
      </p>
    </div>
  )
}
