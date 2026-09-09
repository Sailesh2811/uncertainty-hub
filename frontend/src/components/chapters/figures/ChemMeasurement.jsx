import { useMemo, useState } from 'react'
import {
  CHEMICAL_ACCURACY,
  EQUILIBRIUM_BOHR,
  GROUPING_FACTOR,
  h2QubitHamiltonian,
  shotsForAccuracy,
} from './quantumChemistry.js'

/**
 * Fig. - the number that decides whether a variational calculation is
 * possible, which is not the qubit count.
 *
 * The Hamiltonian on the left is the real one: the four-qubit Jordan-Wigner
 * Hamiltonian of H2, built here from the integrals this chapter computed and
 * decomposed into Pauli strings by projection. Fifteen terms, which is the
 * published count for this molecule in this basis.
 *
 * The panel underneath prices it. Each circuit run yields one sample worth
 * plus or minus a term's coefficient, so the error falls as one over the
 * square root of the shot count and the shot count needed grows as the square
 * of the coefficients' one-norm over the accuracy. For the smallest molecule
 * there is, at the accuracy chemistry actually needs, that is millions of
 * runs for a single energy, and an optimizer needs thousands of energies.
 */

const OPTIMIZER_STEPS = 1000

const ACCURACIES = [
  { label: 'chemical accuracy', value: CHEMICAL_ACCURACY },
  { label: '10x looser', value: CHEMICAL_ACCURACY * 10 },
  { label: '100x looser', value: CHEMICAL_ACCURACY * 100 },
]

/** A count, said in words a reader can hold on to. */
function scale(value) {
  if (value >= 1e12) return `${(value / 1e12).toFixed(1)} trillion`
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)} billion`
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)} million`
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)} thousand`
  return value.toFixed(0)
}

export default function ChemMeasurement() {
  const [pick, setPick] = useState(0)
  const target = ACCURACIES[pick]

  const qubitH = useMemo(() => h2QubitHamiltonian(EQUILIBRIUM_BOHR), [])
  const shots = shotsForAccuracy(qubitH.oneNorm, target.value)
  const grouped = shots / GROUPING_FACTOR

  const largest = Math.max(...qubitH.terms.map((t) => Math.abs(t.coefficient)))

  return (
    <div className="fig12-panel fig-chem-shots">
      <div className="fig-chem-terms" aria-label="The Pauli terms of the H2 Hamiltonian">
        {qubitH.terms.map((term) => (
          <div key={term.label} className="fig-chem-term">
            <span className="fig-chem-term-label">{term.label}</span>
            <span className="fig-chem-term-bar">
              <i style={{ width: `${(Math.abs(term.coefficient) / largest) * 100}%` }} />
            </span>
            <span className="fig-chem-term-value">{term.coefficient.toFixed(5)}</span>
          </div>
        ))}
      </div>

      <p className="fig12-label">
        The four-qubit Hamiltonian of H2, term by term, ordered by size. Built
        from the integrals this chapter computed, not copied from anywhere.
      </p>

      <div className="fig12-chips" role="group" aria-label="How accurate the answer has to be">
        {ACCURACIES.map((a, i) => (
          <button
            key={a.label}
            type="button"
            className={`fig12-chip${i === pick ? ' is-active' : ''}`}
            onClick={() => setPick(i)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Terms to measure</dt>
          <dd>{qubitH.termCount - 1} plus a constant</dd>
        </div>
        <div>
          <dt>Coefficient one-norm</dt>
          <dd>{qubitH.oneNorm.toFixed(4)} Ha</dd>
        </div>
        <div>
          <dt>Shots for one energy</dt>
          <dd className="is-bad">{scale(shots)}</dd>
        </div>
        <div>
          <dt>Grouping commuting terms</dt>
          <dd>{scale(grouped)}</dd>
        </div>
        <div>
          <dt>For a {OPTIMIZER_STEPS}-step optimization</dt>
          <dd className="is-bad">{scale(grouped * OPTIMIZER_STEPS)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        This is two electrons in two orbitals, the smallest interesting
        molecule in chemistry, on four qubits. The measurement bill for one
        energy evaluation is already in the millions of circuit runs, and a
        variational algorithm needs one such evaluation per optimizer step.
        Loosen the accuracy and the bill falls as the square, which is the
        same statement read the other way: the accuracy chemistry needs is
        exactly what makes this expensive.
      </p>

      <p className="fig12-note">
        The grouping row assumes a factor of {GROUPING_FACTOR} from measuring
        commuting terms together. That is a deliberately conservative
        illustration rather than a computed result, and better grouping
        strategies do considerably better. It does not change the shape of the
        problem: the shot count still grows as the square of the accuracy
        asked for, and it grows with molecule size on top of that. This, not
        the qubit count, is what stands between variational quantum chemistry
        and a useful answer.
      </p>
    </div>
  )
}
