import { useState } from 'react'
import { CLAIMS } from './qaoa.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * The mirror of VqeTable.jsx and HamiltonianTable.jsx, for QAOA's own
 * misconceptions. Selecting a row gives the reason it holds or fails; the
 * facts panel underneath is the ordinary reference summary.
 */

const FACTS = [
  { k: 'The problem', v: 'A combinatorial optimisation problem, most often Max-Cut on a graph' },
  { k: 'The state', v: 'p layers of a cost phase and a mixer, applied to the equal superposition' },
  { k: 'What the cost layer does alone', v: 'Nothing to probability. Only phase' },
  { k: 'What the mixer buys', v: 'Interference, which turns that phase into probability' },
  { k: 'The measurement', v: 'One circuit, every edge read at once, no basis change needed' },
  { k: 'What comes back', v: 'A distribution over bitstrings, scored classically after sampling' },
  { k: 'More layers', v: 'Never lower the best reachable answer, but cost more angles to tune' },
  { k: 'Status', v: 'A heuristic that runs on hardware that exists, with no proven advantage' },
]

export default function QaoaClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-qaoa-table">
      <table className="fig12-table fig-qaoa-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.claim}</button>
              </th>
              <td className={row.holds ? 'is-key' : 'is-neg'}>{row.holds ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig12-verdict${CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-qaoa-facts">
        {FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
