import { useState } from 'react'
import { CLAIMS } from './surfaceCode.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * The surface code is the code that will actually be built, which makes it
 * the one most often oversold: readers meet it in the middle of a company's
 * press release rather than a derivation, and the sentences below are the
 * ones that show up there.
 */

const FACTS = [
  { k: 'The precedent', v: 'A repetition code catches one kind of error. A surface code interleaves two families of local checks to catch both.' },
  { k: 'The check', v: 'A weight 4 (bulk) or weight 2 (boundary) parity, read onto an ancilla by CNOTs, never reaching past its nearest neighbours' },
  { k: 'The syndrome', v: 'Which checks fired, computed from Pauli commutation, not the identity of the error, which a decoder still has to infer' },
  { k: 'The logical operators', v: 'Strings of X or Z crossing the patch edge to edge; the shortest one is the code distance' },
  { k: 'Distance and tolerance', v: 'A distance d patch corrects any floor((d-1)/2) errors, at a cost of d^2 data qubits' },
  { k: 'The threshold', v: 'Below it, a bigger patch helps. Above it, a bigger patch has strictly more ways to fail' },
]

export default function SurfaceClaimsTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-surf-claims-panel">
      <table className="fig12-table fig-surf-claims">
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

      <dl className="fig12-readout fig-surf-facts">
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
