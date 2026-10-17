import { useState } from 'react'

/**
 * Fig. — the circuit for e^{-i theta ZZ}, staged.
 *
 * A CNOT computes the parity of two qubits onto the second one: it maps
 * |00> and |11> to a second qubit reading 0, and |01> and |10> to it reading
 * 1, which is exactly the eigenvalue pattern of Z0Z1 (+1 on the first pair,
 * -1 on the second). So a Z rotation on that second qubit, sandwiched between
 * a CNOT and its inverse (also a CNOT), rotates by a phase that depends on
 * the parity of the original two qubits: precisely e^{-i theta Z0Z1}. Nothing
 * here is approximate. This construction is exact for any two-qubit Z-type
 * term, and the same idea with a basis change in front and behind reaches any
 * Pauli string at all.
 */

const STAGES = [
  { label: 'Start', desc: 'The two qubits, in whatever state the rest of the circuit has prepared.' },
  { label: 'CNOT, 0 controls 1', desc: 'Writes the parity of q0 and q1 onto q1, without disturbing q0.' },
  { label: 'Rz(2 theta) on q1', desc: 'A phase that depends only on that parity: the whole point of the construction.' },
  { label: 'CNOT, 0 controls 1', desc: 'Undoes the parity computation, since CNOT is its own inverse, leaving q0 and q1 as they were apart from the phase.' },
]

export default function HamCircuit() {
  const [theta, setTheta] = useState(0.6)
  const [stage, setStage] = useState(0)

  return (
    <div className="fig12-panel">
      <div className="fig-vqe-wire">
        <span className="fig-vqe-ket">q0</span>
        <span className={`fig-vqe-gate${stage === 1 || stage === 3 ? ' is-basis' : ''}`}>{stage === 1 || stage === 3 ? 'control' : '.'}</span>
        <span className="fig-vqe-gate" style={{ opacity: stage >= 2 ? 1 : 0.35 }}>.</span>
      </div>
      <div className="fig-vqe-wire">
        <span className="fig-vqe-ket">q1</span>
        <span className={`fig-vqe-gate${stage === 1 || stage === 3 ? ' is-basis' : ''}`}>{stage === 1 || stage === 3 ? 'target' : '.'}</span>
        <span className="fig-vqe-gate" style={{ opacity: stage === 2 ? 1 : 0.35 }}>Rz({(2 * theta).toFixed(2)})</span>
      </div>

      <div className="fig12-chips" role="group" aria-label="Circuit stage">
        {STAGES.map((s, i) => (
          <button key={s.label + i} type="button" className={`fig12-chip${i === stage ? ' is-active' : ''}`} onClick={() => setStage(i)}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>theta = <b>{theta.toFixed(2)}</b></span>
        <input type="range" min="0" max={(Math.PI).toFixed(3)} step="0.01" value={theta} onChange={(e) => setTheta(Number(e.target.value))} aria-valuetext={`theta ${theta.toFixed(2)} radians`} />
      </label>

      <p className="fig12-note">{STAGES[stage].desc}</p>

      <p className="fig12-note">
        For a single-qubit term such as X0 or Z0 there is no parity to compute:
        the whole circuit is one rotation, on that one wire. The CNOT staircase
        only appears once a term touches more than one qubit, and it grows by
        two CNOTs for every additional qubit the term reaches.
      </p>
    </div>
  )
}
