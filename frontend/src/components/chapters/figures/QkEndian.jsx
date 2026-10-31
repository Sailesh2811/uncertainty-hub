import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { probabilities, oneGate, bitOfQubit } from '../../../lib/programming/qasm.js'

/**
 * Fig. — which digit of a Qiskit label is qubit 0.
 *
 * Choose the qubit an X gate acts on, with two or three qubits. The figure
 * prints the one outcome the circuit gives, then writes each digit of the
 * label under the qubit it belongs to. Qubit 0 is always the rightmost digit:
 * Qiskit writes labels with the highest-numbered qubit on the left.
 */
export default function QkEndian() {
  const [n, setN] = useState(2)
  const [k, setK] = useState(0)
  const q = Math.min(k, n - 1)
  const label = Object.keys(probabilities(oneGate('x', q, n)))[0]
  const digits = label.split('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of qubits">
        {[2, 3].map((v) => (
          <button key={v} type="button" className={`fig-dm-chip${n === v ? ' is-on' : ''}`} aria-pressed={n === v} onClick={() => setN(v)}>
            {v} qubits
          </button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Qubit the X gate acts on">
        {Array.from({ length: n }, (_, i) => (
          <button key={i} type="button" className={`fig-dm-chip${q === i ? ' is-on' : ''}`} aria-pressed={q === i} onClick={() => setK(i)}>
            <code>qc.x({i})</code>
          </button>
        ))}
      </div>

      <table aria-label="The outcome label, digit by digit" style={{ borderCollapse: 'collapse', margin: '4px auto', fontFamily: 'var(--font-mono)' }}>
        <tbody>
          <tr>
            <th scope="row" style={{ padding: '4px 10px', color: 'var(--text-muted)', fontWeight: 400, fontSize: 12 }}>Label</th>
            {digits.map((d, i) => (
              <td key={i} style={{ padding: '4px 12px', fontSize: 22, textAlign: 'center', color: d === '1' ? 'var(--signal)' : 'var(--text-primary)' }}>{d}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" style={{ padding: '4px 10px', color: 'var(--text-muted)', fontWeight: 400, fontSize: 12 }}>Qubit</th>
            {digits.map((_, i) => (
              <td key={i} style={{ padding: '4px 12px', fontSize: 12, textAlign: 'center', color: 'var(--text-muted)' }}>q{n - 1 - i}</td>
            ))}
          </tr>
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>Outcome: <b>{label}</b> with probability <b>1</b></span>
        <span>Qubit {q} reads: <b>{bitOfQubit(label, q)}</b></span>
      </p>
      <SettledReadout text={`X on qubit ${q} of ${n}: the label is ${label}. Qubit 0 is the rightmost digit.`} />
    </div>
  )
}
