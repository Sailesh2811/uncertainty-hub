import { useState } from 'react'
import { circuitDepth } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — what a Trotter run actually costs in gates.
 *
 * The count is steps times term exponentials per step. Every one of
 * those three factors is something the rest of the chapter has already given
 * a reader a reason to move: more steps for accuracy (part 06), more terms
 * for a bigger or more connected system (part 03), a higher-order formula for
 * better accuracy per step but more gates per step (part 08). This figure
 * puts the three together so the multiplication is visible rather than
 * implied.
 */

const TERM_COUNTS = [
  { terms: 2, what: 'This chapter\'s one-qubit example, X + Z' },
  { terms: 3, what: 'The two-qubit example, X0 + Z0 + 0.5 Z0Z1' },
  { terms: 40, what: 'A 20-site Heisenberg chain, nearest-neighbour only' },
  { terms: 631, what: 'LiH in a minimal basis, on 12 qubits' },
]

export default function HamDepth() {
  const [steps, setSteps] = useState(20)
  const [row, setRow] = useState(1)
  const [order, setOrder] = useState(1)

  const termCount = TERM_COUNTS[row].terms
  const depth = circuitDepth(steps, termCount, order)

  return (
    <div className="fig12-panel fig-hamdepth">
      <label className="fig12-slider">
        <span>Trotter steps = <b>{steps}</b></span>
        <input type="range" min="1" max="200" value={steps} onChange={(e) => setSteps(Number(e.target.value))} aria-valuetext={`${steps} Trotter ${steps === 1 ? 'step' : 'steps'}`} />
      </label>

      <div className="fig12-chips" role="group" aria-label="Product formula order">
        <button type="button" className={`fig12-chip${order === 1 ? ' is-active' : ''}`} onClick={() => setOrder(1)}>First order</button>
        <button type="button" className={`fig12-chip${order === 2 ? ' is-active' : ''}`} onClick={() => setOrder(2)}>Second order</button>
      </div>

      <table className="fig12-table">
        <thead><tr><th>System</th><th>Terms</th><th>Term exponentials at these settings</th></tr></thead>
        <tbody>
          {TERM_COUNTS.map((r, i) => (
            <tr key={r.terms} className={i === row ? 'is-current' : ''}>
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === row} onClick={() => setRow(i)}>{r.what}</button>
              </th>
              <td>{r.terms.toLocaleString('en-US')}</td>
              <td className="is-key">{circuitDepth(steps, r.terms, order).toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Exponentials per step</dt>
          <dd>{order === 2 ? `2 x ${termCount} - 1 = ${2 * termCount - 1}` : termCount}</dd>
        </div>
        <div>
          <dt>Exponentials for the selected row</dt>
          <dd className={depth > 5000 ? 'is-bad' : 'is-key'}>{depth.toLocaleString('en-US')}</dd>
        </div>
      </dl>
      <SettledReadout text={`Selected system: ${depth.toLocaleString('en-US')} term exponentials.`} />

      <p className="fig12-note">
        Each exponential is at least one gate, and a term on k qubits costs
        a CNOT staircase of 2(k - 1) CNOTs around one rotation. Terms on
        separate qubits can sometimes run side by side, but the qubits must
        stay coherent through every step of the run, which is why a near-term
        device runs out of budget for Trotter steps long before it runs out
        of qubits.
      </p>
    </div>
  )
}
