import { useState } from 'react'
import { CLAIMS } from './vqe.js'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * VQE attracts a specific kind of overstatement, and it is a more dangerous
 * kind than Grover's. Grover's mis-statements are about scale. These are about
 * correctness: an ansatz that cannot reach the answer, or a noisy landscape
 * whose minimum is in the wrong place, produces a run that looks exactly like
 * a successful one. There is no error message and the reported number is still
 * a valid upper bound on something.
 *
 * So each row is a sentence a reader might repeat after a short account, and
 * selecting it gives the reason it holds or fails. The facts panel underneath
 * is the ordinary reference summary.
 */

const FACTS = [
  { k: 'The problem', v: 'The smallest eigenvalue of a Hamiltonian, which is a ground state energy' },
  { k: 'The promise', v: 'Any trial state gives an energy at or above the true ground energy' },
  { k: 'The ansatz', v: 'A parameterised circuit. It fixes the set of states that can ever be reached' },
  { k: 'The measurement', v: 'One Pauli term per circuit, each in its own basis, summed classically' },
  { k: 'The optimiser', v: 'Ordinary classical minimisation, usually with parameter-shift gradients' },
  { k: 'Cost per energy', v: 'Terms multiplied by shots, and the error falls only as one over root shots' },
  { k: 'Fails when', v: 'The ansatz cannot reach the ground state, the landscape is flat, or noise moves it' },
  { k: 'Status', v: 'A heuristic that runs on hardware that exists, with no proven advantage' },
]

export default function VqeTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-vqe-table">
      <table className="fig12-table fig-vqe-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.claim}</button>
              </th>
              <td className={row.holds ? 'is-key' : 'is-neg'}>{row.holds ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig12-verdict${CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-vqe-facts">
        {FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
