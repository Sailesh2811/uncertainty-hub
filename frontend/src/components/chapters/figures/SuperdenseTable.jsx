import { useState } from 'react'
import { circuitOf, run, populated, allStates } from './registerMath.js'
import { DISTRIBUTE, DECODE, MESSAGES, readWires } from './superdense.js'

/**
 * Fig. — the whole protocol as one table, every message at once.
 *
 * The closing table follows a single message all the way across: the gate
 * Alice applies, the Bell state the pair lands in, the state after Bob undoes
 * the entangling circuit, and the two wires he finally reads.
 *
 * The toggle exists because of one specific confusion this chapter has to
 * defuse. The ket label writes the higher numbered qubit first, so the state
 * Bob ends in for message 01 is labelled |10>. A reader comparing labels to
 * messages will conclude the protocol is scrambled. Switching the last column
 * between the label and the wires shows that nothing is scrambled and that
 * only the printing order differs.
 */

export default function SuperdenseTable() {
  const [asWires, setAsWires] = useState(true)

  const rows = MESSAGES.map((m) => {
    const encoded = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
    const decoded = run(circuitOf(2, [...DISTRIBUTE, ...m.gates, ...DECODE]))
    const final = allStates(decoded, 2).find((s) => s.prob > 0.999)
    return {
      ...m,
      terms: populated(encoded, 2),
      label: final ? final.label : '?',
      wires: final ? readWires(final.index) : '?',
      certain: !!final,
    }
  })

  const allCorrect = rows.every((r) => r.wires === r.bits)

  return (
    <div className="fig6-panel fig-sdt">
      <div className="fig6-chips" role="group" aria-label="How to show Bob's result">
        <button
          type="button"
          className={`fig6-chip${asWires ? ' is-active' : ''}`}
          onClick={() => setAsWires(true)}
        >
          Bob reads his two wires
        </button>
        <button
          type="button"
          className={`fig6-chip${!asWires ? ' is-active' : ''}`}
          onClick={() => setAsWires(false)}
        >
          The same result as a ket label
        </button>
      </div>

      <table className="fig6-table fig-sdt-table">
        <thead>
          <tr>
            <th scope="col">Message</th>
            <th scope="col">Alice applies</th>
            <th scope="col">The pair becomes</th>
            <th scope="col">After Bob decodes</th>
            <th scope="col">{asWires ? 'q0, then q1' : 'Ket label'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.bits} className={r.wires === r.bits ? '' : 'is-off'}>
              <th scope="row">{r.bits}</th>
              <td>{r.gateLabel}</td>
              <td>{r.bell}</td>
              <td>{r.certain ? 'one state, with certainty' : 'still spread out'}</td>
              <td className="is-key">{asWires ? r.wires : `|${r.label}⟩`}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className={`fig6-verdict${asWires && allCorrect ? ' is-on' : ''}`}>
        {asWires
          ? 'The last column is the first column, on every row. Bob recovers exactly the two bits Alice chose, and he does it with certainty rather than on average.'
          : 'Now compare the last column with the first. They look wrong, and nothing is wrong: a ket writes q1 before q0, so the label for message 01 prints as |10⟩. Switch back and the table is diagonal again. This is the single most likely way to convince yourself a correct implementation is broken.'}
      </p>
    </div>
  )
}
