import { useState } from 'react'
import { CLAIMS } from './hamiltonianSim.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * The mirror of VqeTable.jsx, for the misconceptions this chapter's own
 * subject invites. Selecting a row gives the reason it holds or fails; the
 * facts panel underneath is the ordinary reference summary.
 */

const FACTS = [
  { k: 'The target', v: 'U(t) = e^{-iHt}, the operator the Schrodinger equation produces' },
  { k: 'What licenses it', v: 'H Hermitian makes U unitary, which is what a circuit can implement' },
  { k: 'The split', v: 'H written as a sum of Pauli terms, each exponentiated on its own' },
  { k: 'The cost of splitting', v: 'Exact only if the terms commute. Otherwise an error that grows with t' },
  { k: 'The fix', v: 'Trotterization: more, smaller steps, at the price of more gates' },
  { k: 'First order error', v: 'Falls roughly as 1 over the step count' },
  { k: 'Second order error', v: 'Falls roughly as 1 over the step count squared, at 1.5x the gates per step' },
  { k: 'Status', v: 'Runs today on toy Hamiltonians. Useful sizes are limited by circuit depth' },
]

export default function HamiltonianTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel">
      <table className="fig12-table">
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

      <dl className="fig12-readout">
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
