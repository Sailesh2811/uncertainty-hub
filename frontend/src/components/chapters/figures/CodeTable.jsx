import { useState } from 'react'
import { CODES, blindSpots, codeById, detectsAllSingles, errorTable } from './qec.js'

/**
 * Fig. - five codes, written the way codes are actually written.
 *
 * By this point in the chapter a code has been three circuits. The stabiliser
 * notation replaces all three with a list of Pauli strings, and the reason it
 * is worth learning is that the syndrome then falls out of a rule anyone can
 * apply by eye: a check fires when it anticommutes with the error, and two
 * Pauli strings anticommute when they differ, on neither being the identity,
 * in an odd number of places.
 *
 * The grid underneath applies that rule to all 3n single qubit errors on
 * whichever code is selected. Nothing is looked up. So the three qubit codes
 * come out with three blind spots each, visible as a column of empty
 * syndromes, and the three distance-3 codes come out with none, and the
 * difference between [[3,1,1]] and [[5,1,3]] stops being notation.
 *
 * The five qubit code is the one to leave a reader looking at. It is provably
 * the smallest code that corrects any single qubit error, and its checks are
 * not separable into "the X ones" and "the Z ones" at all.
 */

export default function CodeTable() {
  const [id, setId] = useState('shor')
  const code = codeById(id)
  const rows = errorTable(code)
  const blind = blindSpots(code)
  const complete = detectsAllSingles(code)

  return (
    <div className="fig12-panel fig-qec-codes">
      <div className="fig12-chips" role="group" aria-label="Which code to inspect">
        {CODES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig12-chip${c.id === id ? ' is-active' : ''}`}
            onClick={() => setId(c.id)}
          >
            {c.chip}
          </button>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Code</dt>
          <dd className="is-key">{code.label}</dd>
        </div>
        <div>
          <dt>Physical qubits, logical qubits, distance</dt>
          <dd>{code.notation}</dd>
        </div>
        <div>
          <dt>Checks</dt>
          <dd>{code.stabilisers.length}</dd>
        </div>
        <div>
          <dt>Single qubit errors it cannot see</dt>
          <dd className={blind === 0 ? 'is-key' : 'is-bad'}>{blind} of {3 * code.n}</dd>
        </div>
      </dl>

      <p className="fig12-label">The checks, as Pauli strings.</p>
      <ul className="fig-qec-stabs">
        {code.stabilisers.map((s, i) => (
          <li key={s}>
            <span className="fig-qec-stab-key">S{i + 1}</span>
            <code>{s}</code>
          </li>
        ))}
      </ul>

      <p className="fig12-label">
        Every single qubit error, and the syndrome it produces. A row of zeros
        is an error the code is blind to.
      </p>
      <div className="fig-qec-grid-scroll">
        <table className="fig12-table fig-qec-grid">
          <thead>
            <tr>
              <th>On</th>
              {['X', 'Y', 'Z'].map((p) => <th key={p}>{p}</th>)}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: code.n }, (_, q) => (
              <tr key={q}>
                <th scope="row">q{q}</th>
                {['X', 'Y', 'Z'].map((p) => {
                  const row = rows.find((r) => r.qubit === q && r.pauli === p)
                  return (
                    <td key={p} className={row.seen ? 'is-key' : 'is-neg'}>
                      {row.syndrome.join('')}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className={`fig12-verdict${complete ? ' is-on' : ' is-warn'}`}>
        {complete
          ? `Every entry is non-zero, so this code sees all ${3 * code.n} single qubit errors. That is what distance 3 buys, and it is the minimum a code needs before it can correct rather than merely detect.`
          : `${blind} entries are all zeros. Those errors pass through the code without moving a single check, so no decoder, however good, can act on them.`}
      </p>

      <p className="fig12-note">{code.note}</p>
    </div>
  )
}
