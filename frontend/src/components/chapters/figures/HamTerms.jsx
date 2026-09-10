import { useState } from 'react'
import { TERMS_2Q } from './hamiltonianSim.js'

/**
 * Fig. — one Hamiltonian, written as a sum a circuit can build.
 *
 * H = X0 + Z0 + 0.5 Z0Z1, a two-site piece of a transverse-field Ising chain.
 * VQE's version of this decomposition exists because a device can only
 * measure one axis at a time. This chapter's version exists for a different
 * reason: a device cannot exponentiate a sum directly either, only a single
 * Pauli string at a time, so the sum has to be split into terms before any
 * circuit can be written down at all. What each term costs is a circuit
 * fragment, not a separate run, and the fragments are multiplied together to
 * build one time step.
 */
export default function HamTerms() {
  const [selected, setSelected] = useState(0)
  const term = TERMS_2Q[selected]

  return (
    <div className="fig12-panel">
      <div className="fig-vqe-cards">
        {TERMS_2Q.map((t, i) => (
          <button
            key={t.pauli}
            type="button"
            className={`fig-vqe-card${i === selected ? ' is-current' : ''}`}
            style={{ textAlign: 'left', cursor: 'pointer', border: i === selected ? '1px solid var(--ch-accent)' : undefined }}
            onClick={() => setSelected(i)}
          >
            <p className="fig-vqe-card-head">{t.coeff} x {t.pauli}</p>
            <p className="fig12-note" style={{ margin: 0 }}>{t.note}</p>
          </button>
        ))}
      </div>

      <p className="fig12-label">
        H = {TERMS_2Q.map((t) => `${t.coeff} ${t.pauli}`).join(' + ')}
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Selected term</dt>
          <dd className="is-key">{term.coeff} x {term.pauli}</dd>
        </div>
        <div>
          <dt>Qubits it touches</dt>
          <dd>{term.pauli.includes('Z0Z1') || term.pauli === 'Z0 Z1' ? 2 : 1}</dd>
        </div>
        <div>
          <dt>What e^(-i theta term) costs</dt>
          <dd>{term.weight === 2 ? '1 gate, a single rotation' : '5 gates, a CNOT staircase around one rotation'}</dd>
        </div>
      </dl>

      <p className="fig12-note">
        Every term here is exponentiated on its own, in whatever order it is
        written, and the results are multiplied together for one Trotter step.
        Part 05 builds the circuit each of these terms turns into. A real
        molecule or lattice model has anywhere from a handful to several
        thousand such terms, and the circuit for one Trotter step chains every
        one of them.
      </p>
    </div>
  )
}
