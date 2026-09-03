import { useState } from 'react'
import { circuitOf, run } from './registerMath.js'
import { axis, marginal } from './twoQubitMath.js'
import { DISTRIBUTE, MESSAGES } from './superdense.js'

/**
 * Fig. — what an eavesdropper gets, which is nothing.
 *
 * The qubit Alice sends is the only thing that crosses the room, so it is the
 * obvious thing to steal. This figure asks what stealing it is worth.
 *
 * The answer is exactly nothing, and it is not a matter of difficulty. Alice's
 * half of a Bell pair is maximally mixed before her gate and stays maximally
 * mixed after it, for all four messages, because a local gate cannot change
 * the reduced state of the qubit it acts on when that qubit has no state to
 * begin with. Every basis reads a fair coin. There is no clever measurement
 * and no better basis.
 *
 * That is worth a part of its own for two reasons. It closes the "so the two
 * bits are inside the qubit somewhere" reading for good, and it is the first
 * appearance of an idea the whole of quantum cryptography rests on: a message
 * split across two carriers is unreadable from one of them.
 */

const BASES = [
  { id: 'z', label: 'Is it 0 or 1?', axis: axis(0) },
  { id: 'x', label: 'Is it + or −?', axis: axis(Math.PI / 2) },
  { id: 'd', label: 'Anything in between', axis: axis(Math.PI / 3) },
]

export default function TravellingQubit() {
  const [basisId, setBasisId] = useState('z')
  const basis = BASES.find((b) => b.id === basisId)

  const rows = MESSAGES.map((m) => {
    const result = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
    // Alice's wire is q0, which twoQubitMath calls A.
    const [p0, p1] = marginal(result.statevector, 'A', basis.axis)
    const r = result.reducedStates[0]
    return { bits: m.bits, p0, p1, len: Math.hypot(r.x, r.y, r.z) }
  })

  const allSame = rows.every((r) => Math.abs(r.p0 - rows[0].p0) < 1e-9)

  return (
    <div className="fig6-panel fig-trav">
      <div className="fig6-chips" role="group" aria-label="What the eavesdropper measures">
        <span className="fig6-label is-inline">Eve measures the stolen qubit</span>
        {BASES.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`fig6-chip${b.id === basisId ? ' is-active' : ''}`}
            onClick={() => setBasisId(b.id)}
          >
            {b.label}
          </button>
        ))}
      </div>

      <table className="fig6-table fig-trav-table">
        <thead>
          <tr>
            <th scope="col">Alice sent</th>
            <th scope="col">Eve sees the first answer</th>
            <th scope="col">and the second</th>
            <th scope="col">Arrow length</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.bits}>
              <th scope="row">{r.bits}</th>
              <td>{r.p0.toFixed(3)}</td>
              <td>{r.p1.toFixed(3)}</td>
              <td className={r.len < 0.001 ? 'is-key' : ''}>{r.len.toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="fig-trav-bars">
        {rows.map((r) => (
          <div className="fig-trav-bar" key={r.bits}>
            <span className="fig6-label is-inline">{r.bits}</span>
            <span className="fig-trav-track">
              <span className="fig-trav-fill" style={{ width: `${r.p0 * 100}%` }} />
            </span>
          </div>
        ))}
      </div>

      <p className={`fig6-flag${allSame ? ' is-on' : ' is-off'}`}>
        {allSame
          ? 'All four rows are identical, so nothing Eve measures depends on the message.'
          : 'The rows differ, so something leaked.'}
      </p>

      <p className="fig6-verdict is-on">
        Try every basis on the list. The four rows never separate, because the
        half Alice holds has an arrow of length zero and a local gate cannot
        lengthen it. Eve is not being outwitted by a clever encoding: there is
        no measurement on this qubit alone, in any basis, that depends on what
        Alice chose.
      </p>

      <p className="fig6-note">
        This is also the cleanest answer to "are the two bits inside the qubit".
        They are not inside it, and this table is what that claim looks like
        when you test it.
      </p>
    </div>
  )
}
