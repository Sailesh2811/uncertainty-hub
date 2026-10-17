import { useState } from 'react'
import { CLAIMS } from './qec.js'

/**
 * Fig. - the chapter on one page, arranged as claim against reality.
 *
 * Error correction attracts a particular kind of confident summary, and the
 * two sentences that do the most damage are the first two rows here. "It keeps
 * three copies" is wrong in a way that makes the whole subject look easy, and
 * "you measure the qubits to find the error" is wrong in a way that makes it
 * look impossible. Both are said constantly.
 *
 * Selecting a row gives the reason it holds or fails. The panel underneath is
 * the ordinary reference summary a reader would want to keep.
 */

const FACTS = [
  { k: 'The obstacle', v: 'No-cloning, and the fact that measuring the data destroys the state it is protecting' },
  { k: 'The encoding', v: 'One logical qubit spread over many, so no single physical qubit holds any of it' },
  { k: 'The diagnosis', v: 'Parity checks read onto ancillas. They learn where an error is, never what the state is' },
  { k: 'The discretisation', v: 'The syndrome measurement projects a continuous error onto a discrete Pauli' },
  { k: 'The two errors', v: 'X and Z. A code has to handle both, and the three qubit codes handle one each' },
  { k: 'Written as', v: 'A list of Pauli checks. [[n,k,d]] gives qubits used, qubits protected, and distance' },
  { k: 'The condition', v: 'Below the threshold error rate, concatenation drives the logical error to anything you like' },
  { k: 'The price', v: 'Roughly a thousand physical qubits per logical qubit, and continuous decoding throughout' },
]

export default function QecTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-qec-claims-panel">
      <table className="fig12-table fig-qec-claims">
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

      <dl className="fig12-readout fig-qec-facts">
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
