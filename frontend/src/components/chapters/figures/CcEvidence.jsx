import { useState } from 'react'
import { CLAIMS, STATUS } from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - proved, proved relative to an oracle, or believed.
 *
 * The statements of the chapter with their status, from CLAIMS in
 * lib/quantum/complexityClasses.js. The filter shows one status at a time.
 */

const FILTERS = [['all', 'All'], ['theorem', STATUS.theorem], ['oracle', STATUS.oracle], ['conjecture', STATUS.conjecture]]

export default function CcEvidence() {
  const [f, setF] = useState('all')
  const rows = CLAIMS.filter((c) => f === 'all' || c.status === f)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Show statements by status">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" className={`fig-dm-chip${f === k ? ' is-on' : ''}`} aria-pressed={f === k} onClick={() => setF(k)}>
            {label} ({k === 'all' ? CLAIMS.length : CLAIMS.filter((c) => c.status === k).length})
          </button>
        ))}
      </div>
      <div className="fig-nm-recap">
        <table>
          <thead>
            <tr>
              <th scope="col">Statement</th>
              <th scope="col">Status</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.s + c.status}>
                <th scope="row">{c.s}</th>
                <td>{STATUS[c.status]}</td>
                <td>{c.who}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SettledReadout text={`Showing ${rows.length} statements.`} />
    </div>
  )
}
