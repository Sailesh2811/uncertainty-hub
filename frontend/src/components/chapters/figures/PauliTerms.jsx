import { useState } from 'react'
import { GROUND_ANGLE, energy, termBreakdown } from './vqe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — one Hamiltonian, two circuits, and a sum done on the classical side.
 *
 * The formula E = <psi|H|psi> reads as one measurement, and it is not one. A
 * device can only read qubits along one axis, so a term already on that axis
 * is free and every other term needs a basis change in front of the readout.
 * Two terms, two circuits, two separate runs, and then an ordinary weighted
 * sum on a laptop.
 *
 * That is worth a figure rather than a sentence, because the consequence is
 * the dominant cost of real VQE. A molecule's Hamiltonian has hundreds or
 * thousands of Pauli terms, each needing its own circuit and its own shots,
 * and every single energy the optimiser asks for costs all of them. The
 * counter at the bottom turns the reader's term count into circuits per energy
 * and circuits per optimisation.
 *
 * The values come from the project's statevector engine, one run per term, in
 * exactly the arrangement drawn.
 */

const TERM_COUNTS = [
  { terms: 2, what: 'This chapter, Z and X on one qubit' },
  { terms: 15, what: 'H2 in a minimal basis' },
  { terms: 631, what: 'LiH in a minimal basis' },
  { terms: 2951, what: 'A water molecule, modest basis' },
]

export default function PauliTerms() {
  const [theta, setTheta] = useState(GROUND_ANGLE)
  const [row, setRow] = useState(1)

  const terms = termBreakdown(theta)
  const total = energy(theta)
  const count = TERM_COUNTS[row].terms
  const shots = 10000
  const iterations = 200

  return (
    <div className="fig12-panel fig-vqe-terms">
      <label className="fig12-slider">
        <span>theta = <b>{theta.toFixed(2)}</b> rad</span>
        <input
          type="range"
          min="0"
          max={(2 * Math.PI).toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${theta.toFixed(2)} radians`}
        />
      </label>

      <div className="fig-vqe-cards">
        {terms.map((term) => (
          <div key={term.pauli} className="fig-vqe-card">
            <p className="fig-vqe-card-head">Term {term.coeff} x {term.pauli}</p>
            <div className="fig-vqe-wire">
              <span className="fig-vqe-ket">|0&#10217;</span>
              <span className="fig-vqe-gate">Ry({theta.toFixed(2)})</span>
              {term.rotation && <span className="fig-vqe-gate is-basis">{term.rotation}</span>}
              <span className="fig-vqe-meter">read</span>
            </div>
            <dl className="fig12-readout">
              <div>
                <dt>Measured &lt;{term.pauli}&gt;</dt>
                <dd className="is-key">{term.value.toFixed(4)}</dd>
              </div>
              <div>
                <dt>Contributes</dt>
                <dd>{term.contribution.toFixed(4)}</dd>
              </div>
            </dl>
            <p className="fig12-note">{term.note}</p>
          </div>
        ))}
      </div>

      <p className="fig12-label">
        Added up on the classical side: {terms.map((t) => t.contribution.toFixed(4)).join(' + ')}
        {' = '}<b>{total.toFixed(4)}</b>. The device never held this number.
      </p>
      <SettledReadout text={`theta ${theta.toFixed(2)} radians: energy ${total.toFixed(4)}.`} />

      <table className="fig12-table fig-vqe-terms-table">
        <thead>
          <tr><th>Hamiltonian</th><th>Pauli terms</th><th>Circuits per energy</th></tr>
        </thead>
        <tbody>
          {TERM_COUNTS.map((r, i) => (
            <tr key={r.terms} className={i === row ? 'is-current' : ''}>
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === row} onClick={() => setRow(i)}>{r.what}</button>
              </th>
              <td>{r.terms.toLocaleString('en-US')}</td>
              <td className="is-key">{r.terms.toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Shots per term, say</dt>
          <dd>{shots.toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>Shots for one energy</dt>
          <dd>{(count * shots).toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>Energies in a {iterations} step run, one parameter</dt>
          <dd>{(iterations * 3).toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>Shots for the whole run</dt>
          <dd className={count * shots * iterations * 3 > 1e8 ? 'is-bad' : 'is-key'}>
            {(count * shots * iterations * 3).toExponential(2)}
          </dd>
        </div>
      </dl>

      <p className="fig12-note">
        Terms that commute and share a basis can be read from the same
        circuit, so the real circuit count is smaller than the term count.
        Grouping is one of the main things that makes VQE practical, and it
        divides the cost by a constant factor rather than changing how it
        grows. The last row of the readout assumes one parameter. A real ansatz
        has hundreds, and each one needs its own pair of circuits per step.
      </p>
    </div>
  )
}
