import { useState } from 'react'
import { FT_CLAIMS } from './faultTolerance.js'

/**
 * Fig. - the chapter on one page, as claim against reality.
 *
 * Fault tolerance is the part of the field most often summarised in a single
 * confident sentence, usually one about qubit counts or about error
 * correction "solving" noise. The rows below are those sentences, and every
 * verdict points back at a figure in this chapter that settled it.
 */

const FACTS = [
  { k: 'The distinction', v: 'Error correction is a property of a code. Fault tolerance is a property of the circuits that run it' },
  { k: 'The rule', v: 'A gadget is fault tolerant when one fault inside it leaves at most one error per block, which is what transversality buys' },
  { k: 'The theorem', v: 'Below threshold, concatenation drives the logical error rate down doubly exponentially at polylogarithmic cost' },
  { k: 'The obstruction', v: 'Eastin-Knill: no code has a transversal universal gate set, so some gate always has to be bought from outside' },
  { k: 'The purchase', v: 'Magic state distillation, 15 states with error p into 1 with error 35p^3, using only Clifford gates the code does safely' },
  { k: 'The bill', v: 'Two budgets, not one: 2d^2 physical qubits per logical qubit, and d code cycles per non-Clifford gate' },
]

export default function FtClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-ft-claims-panel">
      <table className="fig12-table fig-ft-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {FT_CLAIMS.map((row, i) => (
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
        <p className={`fig12-verdict${FT_CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {FT_CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-ft-facts">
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
