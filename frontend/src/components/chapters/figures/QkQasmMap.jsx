import { useState } from 'react'
import SettledReadout from './SettledReadout'
import QkCircuit from './QkCircuit.jsx'
import { BELL, BELL_QASM2 } from '../../../lib/programming/qasm.js'

/**
 * Fig. — the Bell program in OpenQASM 2, line by line, beside its circuit.
 *
 * Choose a line. The lines that make a gate, a barrier or a measurement light
 * up the matching element of the circuit; the four set-up lines (version,
 * include, the two registers) draw nothing, and say so.
 */

const NOTES = [
  'The version line. Every OpenQASM 2 program starts with it.',
  'Loads the standard gate library, qelib1.inc, which defines h, cx and the other common gates.',
  'Declares a quantum register named q with 2 qubits, q[0] and q[1]. All start in |0⟩.',
  'Declares a classical register named c with 2 bits, where measurement results go.',
  'A Hadamard gate on qubit q[0].',
  'A CNOT: control q[0], target q[1]. The control is written first.',
  'A barrier across both qubits. It changes no state; it stops a compiler moving gates across it.',
  'Measures q[0] and writes the result into bit c[0].',
  'Measures q[1] and writes the result into bit c[1].',
]

// Lines 4 onward are the operations, in order.
const FIRST_OP_LINE = 4

export default function QkQasmMap() {
  const lines = BELL_QASM2.split('\n')
  const [at, setAt] = useState(5)
  const opIndex = at >= FIRST_OP_LINE ? at - FIRST_OP_LINE : -1

  return (
    <div className="fig-dm-panel">
      <ol aria-label="The program, one line per button"
        style={{ listStyle: 'none', margin: 0, padding: '4px 0', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface-code)' }}>
        {lines.map((l, i) => (
          <li key={l}>
            <button type="button" aria-pressed={at === i} onClick={() => setAt(i)}
              style={{
                width: '100%',
                textAlign: 'left',
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
                padding: '3px 8px',
                border: 0,
                borderLeft: `3px solid ${at === i ? 'var(--signal)' : 'transparent'}`,
                background: at === i ? 'var(--surface-soft)' : 'transparent',
                color: 'var(--text-primary)',
                cursor: 'pointer',
              }}>
              <code>{l}</code>
            </button>
          </li>
        ))}
      </ol>

      <QkCircuit circ={BELL} highlight={opIndex} label={`The Bell circuit. ${opIndex >= 0 ? `Line ${at + 1} is operation ${opIndex + 1}.` : `Line ${at + 1} draws nothing.`}`} />

      <p className="fig-dm-readout"><span>Line {at + 1}: <b>{NOTES[at]}</b></span></p>
      {opIndex < 0 && <p className="fig-dm-note">This line sets something up. Nothing is drawn for it.</p>}
      <SettledReadout text={`Line ${at + 1}. ${NOTES[at]}`} />
    </div>
  )
}
