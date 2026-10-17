import { useState } from 'react'
import {
  CODE_GATE_SETS,
  TRANSVERSAL_GATES,
  isUniversal,
  missingGates,
  noCodeIsUniversal,
} from './faultTolerance.js'

/**
 * Fig. - Eastin-Knill, shown rather than quoted.
 *
 * The theorem says no quantum error correcting code has a transversal
 * universal gate set. Stated on its own that is a sentence to be believed. As
 * a table it is something to check: read down the T column and every entry
 * that says yes is a row whose Hadamard says no. The two codes whose holes are
 * complementary, Steane and Reed-Muller, are exactly the pair that code
 * switching moves between, and that pairing only becomes visible when the
 * codes are laid out side by side.
 */

export default function FtGateSet() {
  const [open, setOpen] = useState(null)
  const current = open === null ? null : CODE_GATE_SETS[open]

  return (
    <div className="fig12-panel fig-ft-gates">
      <table className="fig12-table fig-ft-gate-table">
        <thead>
          <tr>
            <th>Code</th>
            {TRANSVERSAL_GATES.map((g) => <th key={g}>{g}</th>)}
            <th>Universal?</th>
          </tr>
        </thead>
        <tbody>
          {CODE_GATE_SETS.map((code, i) => (
            <tr
              key={code.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{code.name}</button>
              </th>
              {TRANSVERSAL_GATES.map((g) => (
                <td key={g} className={code.transversal[g] ? 'is-key' : 'is-neg'}>
                  {code.transversal[g] ? 'yes' : 'no'}
                </td>
              ))}
              <td className={isUniversal(code.transversal) ? 'is-key' : 'is-neg'}>
                {isUniversal(code.transversal) ? 'yes' : 'no'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a code for what its row means.</p>

      {current && (
        <p className="fig12-verdict is-on">
          {current.name}: {current.note} Missing transversally:{' '}
          {missingGates(current.transversal).join(', ')}.
        </p>
      )}

      <p className={`fig12-verdict${noCodeIsUniversal() ? ' is-warn' : ' is-on'}`}>
        No row says yes in the last column, and that is not an accident of which
        three codes were chosen. Eastin and Knill proved in 2009 that no code
        correcting even one error can have a transversal universal set at all.
        The hole moves from code to code; it never closes.
      </p>

      <p className="fig12-note">
        Read the Steane and Reed-Muller rows against each other. One has every
        Clifford gate and no T; the other has T and no Hadamard. Between them
        they hold a universal set, which is why one real strategy is to switch
        a logical qubit from one code into the other to perform the gate the
        first code cannot do, and switch back. The other strategy, and the one
        the surface code actually uses, is the next part.
      </p>
    </div>
  )
}
