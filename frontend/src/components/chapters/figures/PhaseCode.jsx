import { useState } from 'react'
import { CODE_BASES, basisById, branchOf } from './qec.js'

/**
 * Fig. - the same code in two bases, and the blind spot each one has.
 *
 * The three qubit code is not a quantum code that happens to miss phase
 * errors. It is a classical code, run on quantum hardware, and its blind spot
 * is exactly the part of the state that classical hardware does not have.
 *
 * The repair is a change of basis and nothing else. H turns Z into X, so
 * putting a Hadamard on each data qubit before the same two parity checks
 * gives a code whose code words are |+++> and |---> and which catches every
 * phase flip. The figure runs both, against both kinds of error, on the engine.
 *
 * The grid is the point. Each code has one column at fidelity 1 and one column
 * at fidelity 0, and the two codes have them the other way round. Neither one
 * protects a qubit. That is the argument part 07 needs before Shor's nine
 * qubit construction can look like anything other than an arbitrary pile of
 * gates.
 */

const ERRORS = [
  { id: 'X', label: 'X on q1', type: 'X' },
  { id: 'Z', label: 'Z on q1', type: 'Z' },
  { id: 'Y', label: 'Y on q1', type: 'Y' },
]

export default function PhaseCode() {
  const [basis, setBasis] = useState('bit')
  const [errorId, setErrorId] = useState('Z')

  const code = basisById(basis)
  const error = ERRORS.find((e) => e.id === errorId) ?? ERRORS[0]
  const theta = Math.PI / 2
  const branch = branchOf(theta, { basis, qubit: 1, type: error.type })
  const saved = branch.fidelity > 0.999
  const seen = branch.syndrome !== '00'

  return (
    <div className="fig12-panel fig-qec-phase">
      <div className="fig12-chips" role="group" aria-label="Which code to run">
        {CODE_BASES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig12-chip${c.id === basis ? ' is-active' : ''}`}
            onClick={() => setBasis(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="fig12-chips" role="group" aria-label="Which error to apply">
        {ERRORS.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`fig12-chip${e.id === errorId ? ' is-active' : ''}`}
            onClick={() => setErrorId(e.id)}
          >
            {e.label}
          </button>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Code words</dt>
          <dd>{code.encoded}</dd>
        </div>
        <div>
          <dt>Syndrome read</dt>
          <dd className={seen ? 'is-key' : 'is-bad'}>{branch.syndrome}</dd>
        </div>
        <div>
          <dt>Fidelity after correction</dt>
          <dd className={saved ? 'is-key' : 'is-bad'}>{branch.fidelity.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Catches</dt>
          <dd>{code.catches} errors only</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${saved ? ' is-on' : ' is-warn'}`}>
        {saved
          ? `The ${code.label.toLowerCase()} sees this error and undoes it exactly. Its checks anticommute with ${code.catches}, so the ancillas move.`
          : seen
            ? 'The syndrome fires, so the code knows something happened, and the correction still does not restore the state. A Y error is a bit flip and a phase flip at once, and this code can only undo one of them.'
            : `Nothing moved. A ${error.type} error commutes with both checks of this code, so the ancillas read 00, the correction step does nothing, and the state is gone with no warning at all.`}
      </p>

      <p className="fig12-note">
        Work through all six combinations. Each code repairs one kind of error
        and is destroyed by the other, and the Y row is destroyed by both. The
        two codes are the same two parity checks with a Hadamard on each data
        qubit, which is the whole of the difference: <b>H turns Z into X</b>, so
        a code that catches bit flips in one basis catches phase flips in the
        other. Neither one, on its own, protects a qubit.
      </p>
    </div>
  )
}
