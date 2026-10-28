import { useState } from 'react'
import { searchGap, searchGaps, scheduleKnots, SEARCH_T90 } from '../../../lib/quantum/adiabatic.js'
import AdiaFrame from './AdiaFrame.jsx'
import { pathOf } from './adiaPath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - adiabatic search (Roland and Cerf 2002).
 *
 * Top: the gap g(s) = √(1 − 4(1 − 1/N) s(1 − s)), whose minimum 1/√N sits
 * at s = ½. Bottom: how s moves in time. The linear schedule is the
 * diagonal; the local schedule ds/dt ∝ g(s)² crosses the narrow middle
 * slowly and the wide ends fast. The readout is the run time each schedule
 * needs to reach success 0.9, found by simulation.
 */

const Ns = SEARCH_T90.map((r) => r.N)
const grid = Array.from({ length: 101 }, (_, k) => k / 100)

export default function AdiaSearch() {
  const [N, setN] = useState(64)
  const row = SEARCH_T90.find((r) => r.N === N)
  const knots = scheduleKnots(searchGaps(N, 401), 1, 'adapted')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of items N">
        {Ns.map((n) => (
          <button key={n} type="button" aria-pressed={N === n} className={`fig-dm-chip${N === n ? ' is-on' : ''}`} onClick={() => setN(n)}>
            N = {n}
          </button>
        ))}
      </div>

      <AdiaFrame H={130} x={[0, 1]} y={[0, 1.2]} xticks={[0, 0.5, 1]} yticks={[0, 1]} xlabel="path s" ylabel="gap g(s)"
        label={`The search gap against s for N ${N}. Its minimum is 1 over root N, ${(1 / Math.sqrt(N)).toFixed(4)}, at s one half.`}>
        {(sx, sy) => (
          <>
            <path d={pathOf(grid.map((s) => [s, searchGap(N, s)]), sx, sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <circle cx={sx(0.5)} cy={sy(1 / Math.sqrt(N))} r="3.5" fill="var(--signal)" />
            <text x={sx(0.5)} y={sy(1 / Math.sqrt(N)) - 8} fontSize="9" textAnchor="middle" fill="var(--signal)">1/√N</text>
          </>
        )}
      </AdiaFrame>

      <AdiaFrame H={130} x={[0, 1]} y={[0, 1]} xticks={[0, 0.5, 1]} yticks={[0, 1]} xlabel="time t / T" ylabel="s"
        label="How s moves in time: the linear schedule is a straight diagonal, the local schedule is flat in the middle where the gap is small.">
        {(sx, sy) => (
          <>
            <path d={pathOf([[0, 0], [1, 1]], sx, sy)} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
            <path d={pathOf(knots.filter((_, k) => k % 4 === 0).map((p) => [p.t, p.s]), sx, sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          </>
        )}
      </AdiaFrame>

      <p className="fig-dm-readout">
        <span>Minimum gap 1/√N: <b>{(1 / Math.sqrt(N)).toFixed(4)}</b></span>
        <span>T for 0.9, linear: <b>{row.linear}</b></span>
        <span>T for 0.9, local: <b>{row.adapted}</b></span>
      </p>
      <SettledReadout text={`N ${N}: minimum gap ${(1 / Math.sqrt(N)).toFixed(4)}; run time for success 0.9 is ${row.linear} with the linear schedule and ${row.adapted} with the local one.`} />
    </div>
  )
}
