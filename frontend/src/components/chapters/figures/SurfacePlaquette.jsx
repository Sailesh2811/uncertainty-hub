import { useState } from 'react'
import { STABILISERS } from './surfaceCode.js'

/**
 * Fig. — one plaquette, and the circuit that reads it.
 *
 * A stabiliser is a Pauli string on paper and a small circuit on hardware:
 * one ancilla in |0>, one CNOT from each data qubit the check touches, then
 * a measurement of the ancilla alone. This figure lets a reader select any
 * of the eight checks and read off exactly that circuit, so "a weight 4
 * check" stops being an abstract phrase and becomes four named gates.
 */

export default function SurfacePlaquette() {
  const [id, setId] = useState('z-tl')
  const s = STABILISERS.find((a) => a.id === id) ?? STABILISERS[0]

  return (
    <div className="fig12-panel fig-surf-plaquette">
      <div className="fig12-chips" role="group" aria-label="Choose a check">
        {STABILISERS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`fig12-chip${a.id === id ? ' is-active' : ''}`}
            onClick={() => setId(a.id)}
          >
            {a.type}, {a.qubits.length === 4 ? 'bulk' : 'edge'}
          </button>
        ))}
      </div>

      <p className="fig12-label">
        A {s.type}-type {s.qubits.length === 4 ? 'bulk' : 'boundary'} check on
        {' '}{s.qubits.length} data qubit{s.qubits.length > 1 ? 's' : ''}.
      </p>

      <ol className="fig-surf-circuit">
        <li>Ancilla starts in <b>|0&gt;</b>.</li>
        {s.qubits.map((q, i) => (
          <li key={q}>
            CNOT, control q{q} (data), target the ancilla.
            {i === 0 && <span className="fig-surf-circuit-note"> {s.type === 'X' ? ' The ancilla starts in |+> instead, and this is a CNOT with the ancilla as control, target q' + q + '.' : ''}</span>}
          </li>
        ))}
        <li>Measure the ancilla{s.type === 'X' ? ' in the X basis (a Hadamard, then a Z measurement)' : ''}. Discard nothing else.</li>
      </ol>

      <dl className="fig12-readout">
        <div>
          <dt>Pauli string</dt>
          <dd className="is-key">{s.string}</dd>
        </div>
        <div>
          <dt>Reads +1 when</dt>
          <dd>{s.qubits.map((q) => `q${q}`).join(', ')} agree in the {s.type === 'X' ? 'X' : 'Z'} basis</dd>
        </div>
        <div>
          <dt>Reads -1 when</dt>
          <dd>an odd number of them disagree</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        {s.qubits.length === 4
          ? 'Four CNOTs and one measurement. Nothing about this circuit changes as the patch grows: a bulk check on a distance 9 patch is the same four gates on a different four qubits.'
          : 'A boundary check is the same idea with two neighbours instead of four, because there is no qubit on the far side of the edge to include.'}
      </p>

      <p className="fig12-note">
        A Z-type check compares data qubits the way the QEC chapter's parity
        checks did: CNOTs into an ancilla, then measure. An X-type check does
        the same job in the other basis, which the QEC chapter's phase flip
        code built by wrapping the same circuit in Hadamards. Here neither
        basis is wrapped; the two families of checks run side by side,
        which is the whole difference part 3 is about.
      </p>
    </div>
  )
}
