import { useState } from 'react'
import { DATA_QUBITS, SYNDROME_TABLE, branchOf } from './qec.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the diagnosis, run on the engine rather than tabulated.
 *
 * A syndrome table is easy to print and easy to disbelieve. The claim it makes
 * is not that four rows exist, it is that reading those two ancilla bits does
 * not disturb the logical state, and no table can show that.
 *
 * So the error is chosen here and the register is actually run: encode, apply
 * the error, extract the two parities onto ancillas, branch on what they say,
 * apply the correction the syndrome names, and compare the result against a
 * clean encode of the same logical state. The fidelity underneath is that
 * comparison. For any single X it comes back at 1, for any logical state,
 * including the ones where the amplitudes are irrational and the code never
 * learned them.
 *
 * The Z row is left selectable on purpose. It reports syndrome 00 and a
 * fidelity of 0: the code says nothing is wrong and the state is destroyed.
 * That failure is the reason part 06 exists, and a reader should meet it here
 * rather than be told about it later.
 */

const ERRORS = [
  { id: 'none', label: 'No error', qubit: null, type: 'I' },
  { id: 'x0', label: 'X on q0', qubit: 0, type: 'X' },
  { id: 'x1', label: 'X on q1', qubit: 1, type: 'X' },
  { id: 'x2', label: 'X on q2', qubit: 2, type: 'X' },
  { id: 'z1', label: 'Z on q1', qubit: 1, type: 'Z' },
]

export default function SyndromeExtract() {
  const [theta, setTheta] = useState(Math.PI / 2)
  const [errorId, setErrorId] = useState('x1')

  const error = ERRORS.find((e) => e.id === errorId) ?? ERRORS[0]
  const branch = branchOf(theta, { qubit: error.qubit, type: error.type })
  const repaired = branch.fidelity > 0.999
  const silent = error.type === 'Z'

  return (
    <div className="fig12-panel fig-qec-syndrome">
      <div className="fig12-chips" role="group" aria-label="Which error to apply">
        {ERRORS.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`fig12-chip${e.id === errorId ? ' is-active' : ''}`}
            aria-pressed={e.id === errorId}
            onClick={() => setErrorId(e.id)}
          >
            {e.label}
          </button>
        ))}
      </div>

      <div className="fig-qec-rows">
        {DATA_QUBITS.map((q) => (
          <div key={q} className="fig-vqe-wire fig-qec-wire">
            <span className="fig-vqe-ket">q{q}</span>
            <span className="fig-vqe-gate">{q === 0 ? 'Ry' : 'X'}</span>
            <span className={`fig-vqe-gate${error.qubit === q && error.type !== 'I' ? ' fig-qec-hit' : ' is-ghost'}`}>
              {error.qubit === q && error.type !== 'I' ? error.type : 'no error'}
            </span>
            <span className="fig-vqe-gate is-basis">parity</span>
            <span className="fig-vqe-meter">
              {branch.accused === q ? 'corrected' : 'left alone'}
            </span>
          </div>
        ))}
        <div className="fig-vqe-wire fig-qec-wire is-ancilla">
          <span className="fig-vqe-ket">a0</span>
          <span className="fig-vqe-gate is-basis">Z0 Z1</span>
          <span className="fig-vqe-meter">
            reads <b className="fig-qec-bit">{branch.s1}</b>
          </span>
        </div>
        <div className="fig-vqe-wire fig-qec-wire is-ancilla">
          <span className="fig-vqe-ket">a1</span>
          <span className="fig-vqe-gate is-basis">Z1 Z2</span>
          <span className="fig-vqe-meter">
            reads <b className="fig-qec-bit">{branch.s2}</b>
          </span>
        </div>
      </div>

      <label className="fig12-slider">
        <span>
          the logical state being protected: theta = <b>{((theta * 180) / Math.PI).toFixed(0)} degrees</b>
        </span>
        <input
          type="range"
          min="0"
          max={Math.PI.toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${((theta * 180) / Math.PI).toFixed(0)} degrees`}
        />
      </label>

      <table className="fig12-table fig-qec-table">
        <thead>
          <tr><th>Syndrome</th><th>Means</th></tr>
        </thead>
        <tbody>
          {SYNDROME_TABLE.map((row) => (
            <tr key={row.syndrome} className={row.syndrome === branch.syndrome ? 'is-current' : ''}>
              <th scope="row">{row.syndrome}</th>
              <td>{row.meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Syndrome read</dt>
          <dd className="is-key">{branch.syndrome}</dd>
        </div>
        <div>
          <dt>Qubit accused</dt>
          <dd>{branch.accused === null ? 'none' : `q${branch.accused}`}</dd>
        </div>
        <div>
          <dt>Fidelity after correction</dt>
          <dd className={repaired ? 'is-key' : 'is-bad'}>{branch.fidelity.toFixed(4)}</dd>
        </div>
      </dl>
      <SettledReadout text={`${error.label}: syndrome ${branch.syndrome}, ${branch.accused === null ? 'no qubit' : `q${branch.accused}`} accused, fidelity after correction ${branch.fidelity.toFixed(4)}.`} />

      <p className={`fig12-verdict${repaired ? ' is-on' : ' is-warn'}`}>
        {silent
          ? 'The syndrome reads 00 and the code declares the register healthy. The fidelity says otherwise. A phase flip commutes with both parity checks, so it moves the state without moving either ancilla, and the correction step has nothing to act on.'
          : repaired
            ? 'The state comes back exact, at every angle. Nothing in this run ever learned what theta was, and that is the point: the ancillas were asked whether the qubits agree, not what they hold.'
            : 'The correction did not restore the state.'}
      </p>

      <p className="fig12-note">
        Drag theta while an X error is selected. The syndrome does not move.
        The two ancilla readings depend on where the error was and not at all on
        what was being protected, which is exactly the property that lets the
        code look without collapsing anything.
      </p>
    </div>
  )
}
