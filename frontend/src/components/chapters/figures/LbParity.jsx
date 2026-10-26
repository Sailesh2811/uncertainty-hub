import { useState } from 'react'
import { parityTable, alternatingSum } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - parity with too few queries.
 *
 * The pairing algorithm runs Deutsch's algorithm (one query) on each of the
 * first T pairs of bits and guesses the rest. The table lists every input
 * and the probability the output is the right parity. Below N/2 queries
 * every row is 1/2. The second row of numbers is the alternating binomial
 * sum Σ C(N, k)(−1)^k k^j, which is zero for every power j below N: that is
 * why no polynomial of degree below N, and so no algorithm with fewer than
 * N/2 queries, does better than 1/2 on average.
 */

const SIZES = [2, 4]

export default function LbParity() {
  const [N, setN] = useState(4)
  const [T, setT] = useState(1)
  const t = Math.min(T, N / 2)
  const table = parityTable(N, t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of bits N">
        {SIZES.map((s) => (
          <button key={s} type="button" className={`fig-dm-chip${N === s ? ' is-on' : ''}`} aria-pressed={N === s}
            onClick={() => { setN(s); setT((x) => Math.min(x, s / 2)) }}>
            N = {s}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Queries T</span>
          <input type="range" min="0" max={N / 2} step="1" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Queries T" aria-valuetext={`${t}`} />
          <b>{t}</b>
        </label>
      </div>
      <div className="fig-dm-row" role="list" aria-label="Success probability for each input">
        {table.rows.map((r) => (
          <span key={r.x.join('')} role="listitem" className="fig-dm-chip" style={{ cursor: 'default', borderColor: r.p === 1 ? 'var(--signal)' : 'var(--border)' }}>
            {r.x.join('')}: {r.p === 1 ? '1' : '½'}
          </span>
        ))}
      </div>
      <p className="fig-dm-readout">
        <span>worst <b>{table.worst}</b></span>
        <span>average <b>{table.average}</b></span>
        <span>
          Σ<sub>k</sub> C(N, k)(−1)<sup>k</sup>k<sup>j</sup> for j = 0 to {N}: <b>{Array.from({ length: N + 1 }, (_, j) => alternatingSum(N, j)).join(', ')}</b>
        </span>
      </p>
      <SettledReadout text={`N ${N}, ${t} queries: worst ${table.worst}, average ${table.average}.`} />
    </div>
  )
}
