import { useState } from 'react'
import { bitLabel, indexOf } from '../../../lib/programming/frameworks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the same basis state printed two ways.
 *
 * Three qubit switches q0, q1, q2. The figure prints the label Cirq (and
 * PennyLane) would show, q0 first, and the label Qiskit would show, q0 last,
 * with the position of that state in each framework's state vector.
 */

export default function CpOrdering() {
  const [bits, setBits] = useState([1, 0, 0])
  const cirq = bitLabel(bits, 'cirq')
  const qiskit = bitLabel(bits, 'qiskit')
  const flip = (i) => setBits(bits.map((b, j) => (j === i ? 1 - b : b)))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Qubit values">
        {bits.map((b, i) => (
          <button key={i} type="button" aria-pressed={b === 1} className={`fig-dm-chip${b ? ' is-on' : ''}`} onClick={() => flip(i)}>
            q{i} = {b}
          </button>
        ))}
      </div>

      <table className="fig-bell-table" style={{ maxWidth: '22rem', margin: '0 auto' }}>
        <caption className="sr-only">The printed label and the state vector index in each framework</caption>
        <thead>
          <tr>
            <th scope="col">Framework</th>
            <th scope="col">Label</th>
            <th scope="col">Index</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Cirq, PennyLane</th>
            <td data-cp="cirq">{cirq}</td>
            <td>{indexOf(cirq)}</td>
          </tr>
          <tr>
            <th scope="row">Qiskit</th>
            <td data-cp="qiskit">{qiskit}</td>
            <td>{indexOf(qiskit)}</td>
          </tr>
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>Same state, {cirq === qiskit ? 'same label' : 'labels reversed'}</span>
      </p>
      <SettledReadout text={`q0 ${bits[0]}, q1 ${bits[1]}, q2 ${bits[2]}. Cirq prints ${cirq}, Qiskit prints ${qiskit}.`} />
    </div>
  )
}
