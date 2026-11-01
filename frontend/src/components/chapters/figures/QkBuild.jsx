import { useState } from 'react'
import SettledReadout from './SettledReadout'
import QkCircuit from './QkCircuit.jsx'
import { printQasm2, depth, countOps } from '../../../lib/programming/qasm.js'

/**
 * Fig. — a QuantumCircuit is a list of instructions, and dumps() prints it.
 *
 * Press the method calls in any order. Each press appends one instruction
 * to the circuit object, the drawing grows by a column, and the OpenQASM 2
 * text that qasm2.dumps would print for the object grows by a line. Depth
 * and the operation counts are what qc.depth() and qc.count_ops() report.
 */

const CALLS = [
  { label: 'qc.h(0)', op: { name: 'h', params: [], qubits: [0], clbits: [] } },
  { label: 'qc.x(1)', op: { name: 'x', params: [], qubits: [1], clbits: [] } },
  { label: 'qc.cx(0, 1)', op: { name: 'cx', params: [], qubits: [0, 1], clbits: [] } },
  { label: 'qc.measure(0, 0)', op: { name: 'measure', params: [], qubits: [0], clbits: [0] } },
  { label: 'qc.measure(1, 1)', op: { name: 'measure', params: [], qubits: [1], clbits: [1] } },
]

const BELL_CALLS = [0, 2, 3, 4]

export default function QkBuild() {
  const [seq, setSeq] = useState(BELL_CALLS)
  const circ = { qubits: 2, clbits: 2, qreg: 'q', creg: 'c', ops: seq.map((i) => CALLS[i].op) }
  const counts = countOps(circ)
  const countText = Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Append a method call">
        {CALLS.map((c, i) => (
          <button key={c.label} type="button" className="fig-dm-chip" onClick={() => setSeq((s) => (s.length < 8 ? [...s, i] : s))}>
            <code>{c.label}</code>
          </button>
        ))}
      </div>
      <div className="fig-dm-row">
        <button type="button" className="fig-dm-chip" onClick={() => setSeq([])} disabled={!seq.length}>Start empty</button>
        <button type="button" className="fig-dm-chip" onClick={() => setSeq(BELL_CALLS)}>The Bell circuit</button>
      </div>

      {seq.length ? <QkCircuit circ={circ} label={`A circuit of ${seq.length} instructions.`} /> : <p className="fig-dm-note">An empty circuit: two qubit wires and nothing on them.</p>}

      <div className="chapter-code">
        <p className="chapter-code-title">qasm2.dumps(qc)</p>
        <pre className="chapter-code-body"><code>{printQasm2(circ)}</code></pre>
      </div>

      <p className="fig-dm-readout">
        <span>Instructions: <b>{seq.length}</b></span>
        <span>Depth: <b>{depth(circ)}</b></span>
        <span>Counts: <b>{countText}</b></span>
      </p>
      <SettledReadout text={`${seq.length} instructions, depth ${depth(circ)}, counts ${countText}.`} />
    </div>
  )
}
