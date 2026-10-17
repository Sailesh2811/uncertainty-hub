import { useState } from 'react'
import { stateBytes, humanBytes, QUBIT_LANDMARKS, SYSTEMS } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the state vector, and what tracking it in time costs.
 *
 * VQE's cost argument stops at storing one vector. This one goes further: a
 * time evolution is not one vector, it is the same 2^n-dimensional vector
 * held and updated at every one of the Trotter steps the later parts of this
 * chapter build. The dimension is the same wall as VQE's, and it has to be
 * crossed once per step rather than once per run.
 */
export default function HamGrowth() {
  const [n, setN] = useState(10)
  const [steps, setSteps] = useState(50)

  const dimension = 2 ** n
  const bytes = stateBytes(n)
  const landmark = QUBIT_LANDMARKS.find((l) => n <= l.upTo)

  return (
    <div className="fig12-panel">
      <label className="fig12-slider">
        <span>Qubits n = <b>{n}</b></span>
        <input type="range" min="2" max="50" value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={`n ${n} qubits`} />
      </label>
      <label className="fig12-slider">
        <span>Trotter steps in the run = <b>{steps}</b></span>
        <input type="range" min="1" max="200" value={steps} onChange={(e) => setSteps(Number(e.target.value))} aria-valuetext={`${steps} Trotter ${steps === 1 ? 'step' : 'steps'}`} />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>State vector dimension</dt>
          <dd className="is-key">2^{n} = {dimension.toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>One dense copy of it</dt>
          <dd className={n >= 40 ? 'is-bad' : ''}>{humanBytes(bytes)}</dd>
        </div>
        <div>
          <dt>Times it must be updated</dt>
          <dd>{steps.toLocaleString('en-US')}, once per Trotter step</dd>
        </div>
        <div>
          <dt>Adding one qubit</dt>
          <dd>doubles every row above</dd>
        </div>
      </dl>
      <SettledReadout text={`${n} qubits: dimension ${dimension.toLocaleString('en-US')}, one dense copy takes ${humanBytes(bytes)}.`} />

      <p className={`fig12-verdict${n >= 40 ? ' is-warn' : ' is-on'}`}>{landmark.what}</p>

      <table className="fig12-table">
        <thead><tr><th>System</th><th>Qubits</th><th>Where it sits</th></tr></thead>
        <tbody>
          {SYSTEMS.map((s) => (
            <tr key={s.name} className={n === s.n ? 'is-current' : ''}>
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={n === s.n} onClick={() => setN(s.n)}>{s.name}</button>
              </th>
              <td className="is-key">{s.n}</td>
              <td>{s.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig12-label">Select a row to move the slider to it.</p>

      <p className="fig12-note">
        A classical computer that could somehow afford the vector at all still
        has to redo this multiplication once per Trotter step. A ground state
        search asks for one number once. A time evolution asks for the whole
        state, over and over, for as long as the simulated time runs.
      </p>
    </div>
  )
}
