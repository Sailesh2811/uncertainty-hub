import { useState } from 'react'
import { GATES } from './gateMath.js'
import {
  KETS, KET00, applyOn, cnotAB, probs4, fmt4, axis, correlation, concurrence,
} from './twoQubitMath.js'

/**
 * Fig. — the four Bell states, each with the one extra gate that makes it.
 *
 * Four names is four things to memorise. Four names built from the same two
 * gate circuit plus at most one extra gate is one thing to remember, so the
 * figure is arranged around the circuit rather than around the list.
 *
 * The two correlation rows are what stops this being a table of trivia. Φ+ and
 * Ψ+ differ in whether the answers agree or disagree in the 0-or-1 question,
 * which is the difference a reader expects. Φ+ and Φ− agree in that question
 * and disagree in the +-or-- one, which is a difference no classical account of
 * "the answers were fixed in advance" has anywhere to put, and it is the point
 * the Bell test in part 08 will turn into a number.
 *
 * All four have the same entanglement, and the meter says so. Maximal
 * entanglement is not about matching, it is about strength.
 */

const RECIPES = [
  { id: 'Φ+', extra: null, extraLabel: 'nothing' },
  { id: 'Φ−', extra: { U: GATES.Z, on: 'A', label: 'Z on A' }, extraLabel: 'Z on A' },
  { id: 'Ψ+', extra: { U: GATES.X, on: 'B', label: 'X on B' }, extraLabel: 'X on B' },
  { id: 'Ψ−', extra: { U: GATES.X, on: 'B', label: 'X on B', andZ: true }, extraLabel: 'Z on A and X on B' },
]

function build(recipe) {
  let psi = cnotAB(applyOn(GATES.H, 'A', KET00))
  if (recipe.extra) {
    if (recipe.extra.andZ) psi = applyOn(GATES.Z, 'A', psi)
    psi = applyOn(recipe.extra.U, recipe.extra.on, psi)
  }
  return psi
}

const Z = axis(0)
const X = axis(Math.PI / 2)

export default function BellFour() {
  const [pick, setPick] = useState('Φ+')
  const recipe = RECIPES.find((r) => r.id === pick)
  const psi = build(recipe)
  const p = probs4(psi)
  const cz = correlation(psi, Z, Z)
  const cx = correlation(psi, X, X)

  const word = (v) => (v > 0.99 ? 'always agree' : v < -0.99 ? 'always disagree' : 'no pattern')

  return (
    <div className="fig5-panel fig-bell">
      <div className="fig5-chips" role="group" aria-label="Bell state">
        {RECIPES.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`fig5-chip${r.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(r.id)}
          >
            {r.id}
          </button>
        ))}
      </div>

      <ol className="fig5-track">
        <li className="fig5-node is-start">|00⟩</li>
        <li className="fig5-node is-done">H on A</li>
        <li className="fig5-node is-done">CNOT A to B</li>
        <li className={`fig5-node${recipe.extra ? ' is-extra' : ' is-none'}`}>{recipe.extraLabel}</li>
      </ol>

      <div className="fig5-amps">
        {KETS.map((k, i) => (
          <div className="fig5-amp" key={k}>
            <span className="fig5-amp-ket">{k}</span>
            <span className="fig5-amp-bar">
              <span
                className={`fig5-amp-fill${psi[i].re < -0.01 ? ' is-neg' : ''}`}
                style={{ height: `${p[i] * 100}%` }}
              />
            </span>
            <span className="fig5-amp-val">{fmt4(psi[i])}</span>
          </div>
        ))}
      </div>

      <table className="fig5-table fig-bell-table">
        <thead>
          <tr>
            <th scope="col">If both are asked</th>
            <th scope="col">The two answers</th>
            <th scope="col">Correlation</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">0 or 1?</th>
            <td className="is-key">{word(cz)}</td>
            <td>{cz.toFixed(2)}</td>
          </tr>
          <tr>
            <th scope="row">+ or −?</th>
            <td className="is-key">{word(cx)}</td>
            <td>{cx.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      <div className="fig5-meter">
        <span className="fig5-meter-label">Entangled</span>
        <span className="fig5-meter-track">
          <span className="fig5-meter-fill" style={{ width: `${concurrence(psi) * 100}%` }} />
        </span>
        <span className="fig5-meter-val">{concurrence(psi).toFixed(2)}</span>
      </div>

      <p className="fig5-verdict is-on">
        All four sit at 1.00 on the meter, so all four are as entangled as two
        qubits can be. Compare Φ+ with Φ−: the two rows above show they answer
        the first question identically and the second question in opposite ways.
        Which pair of questions you ask decides the correlation you see.
      </p>
    </div>
  )
}
