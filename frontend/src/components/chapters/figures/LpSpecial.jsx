import { useState } from 'react'
import { simplex, pivotLog, basisNames, INFEASIBLE, UNBOUNDED, TIED, BEALE } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the four ways a linear program can surprise you, and what the
 * simplex method reports for each. Infeasible: an artificial stays positive.
 * Unbounded: a column can enter but no row limits it. Tied: a nonbasic
 * column prices at exactly 0 at the optimum. Degenerate: Beale's example
 * returns to its first basis after 6 pivots under the largest-coefficient
 * rule; Bland's rule ends at Z = 5/4.
 */

const CASES = [
  { key: 'infeasible', label: 'Infeasible', lp: INFEASIBLE, box: [6, 6] },
  { key: 'unbounded', label: 'Unbounded', lp: UNBOUNDED, box: [8, 8] },
  { key: 'tied', label: 'Tied', lp: TIED, box: [7, 10] },
  { key: 'cycling', label: 'Degenerate', lp: BEALE },
]

const RUN = {
  infeasible: simplex(INFEASIBLE),
  unbounded: simplex(UNBOUNDED),
  tied: simplex(TIED),
  cycling: simplex(BEALE),
  bland: simplex(BEALE, { rule: 'bland' }),
}

const SAYS = {
  infeasible: 'The method stops at its best tableau with an artificial variable still positive: no point meets every constraint.',
  unbounded: 'x2 can enter, but every entry in its column is negative or zero, so no ratio limits it: Z grows without bound.',
  tied: 'At the optimum a nonbasic column prices at exactly 0, so pivoting it in changes the corner but not Z: a whole edge is optimal.',
  cycling: 'Six degenerate pivots, each with ratio 0, bring back the first basis. The largest-coefficient rule would repeat them for ever.',
}

export default function LpSpecial() {
  const [key, setKey] = useState('infeasible')
  const c = CASES.find((x) => x.key === key)
  const res = RUN[key]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Case">
        {CASES.map((x) => (
          <button key={x.key} type="button" className={`fig-dm-chip${x.key === key ? ' is-on' : ''}`} aria-pressed={x.key === key} onClick={() => setKey(x.key)}>{x.label}</button>
        ))}
      </div>
      {c.box ? (
        <LpPlot lp={c.lp} box={c.box} label={`${c.label}: the region for this problem.`} />
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fig-bell-table" aria-label="Bases visited on Beale's example">
            <thead><tr><th scope="col">Pivot</th><th scope="col">Largest coefficient: basis</th><th scope="col">Bland: basis</th></tr></thead>
            <tbody>
              {Array.from({ length: Math.max(RUN.cycling.steps.length, RUN.bland.steps.length) }, (_, i) => (
                <tr key={i}>
                  <td>{i}</td>
                  <td>{RUN.cycling.steps[i] ? basisNames(RUN.cycling, RUN.cycling.steps[i]).join(', ') : ''}</td>
                  <td>{RUN.bland.steps[i] ? basisNames(RUN.bland, RUN.bland.steps[i]).join(', ') : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="fig-dm-readout">
        <span>Simplex reports: <b>{res.status}{key === 'tied' ? ', with a tie' : ''}</b></span>
        <span>Pivots: <b>{res.pivots}</b></span>
        {key === 'cycling' && <span>Bland’s rule: <b>optimal, Z = {String(RUN.bland.z)}</b></span>}
        {key === 'tied' && <span>Z: <b>{String(res.z)}</b></span>}
        {key === 'unbounded' && <span>Last entering: <b>{pivotLog(res).length ? res.cols[res.steps.at(-1).enter].name : ''}</b></span>}
      </p>
      <p className="fig-dm-note">{SAYS[key]}</p>
      <SettledReadout text={`${c.label}: the simplex method reports ${res.status} after ${res.pivots} pivots.`} />
    </div>
  )
}
