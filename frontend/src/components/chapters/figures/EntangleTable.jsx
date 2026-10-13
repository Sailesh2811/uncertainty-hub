import { useState } from 'react'
import { c, abs2 } from './gateMath.js'
import {
  BELL, tensor, concurrence, blochLength, axis, correlation, crossTerm, fmt4,
} from './twoQubitMath.js'

/**
 * Fig. — every state the chapter used, against every question it asked.
 *
 * The closing table exists to separate two things a reader has probably merged
 * by now: being random and being entangled. |++⟩ is as random as anything in
 * the chapter, both qubits give fifty fifty in the 0-or-1 question, and it is
 * not entangled at all. Φ+ has exactly the same per qubit statistics and is
 * maximally entangled. Reading those two rows side by side is the point.
 *
 * The two correlation columns are what tells them apart, and the |r| column
 * says where the difference lives: a product state leaves each qubit with an
 * arrow of its own, and an entangled state does not.
 */

const R2 = Math.SQRT1_2
const K0 = [c(1), c(0)]
const K1 = [c(0), c(1)]
const KP = [c(R2), c(R2)]

const ROWS = [
  { label: '|00⟩', psi: tensor(K0, K0) },
  { label: '|01⟩', psi: tensor(K0, K1) },
  { label: '|+0⟩', psi: tensor(KP, K0) },
  { label: '|++⟩', psi: tensor(KP, KP) },
  { label: 'Φ+', psi: BELL['Φ+'] },
  { label: 'Φ−', psi: BELL['Φ−'] },
  { label: 'Ψ+', psi: BELL['Ψ+'] },
  { label: 'Ψ−', psi: BELL['Ψ−'] },
]

const Z = axis(0)
const X = axis(Math.PI / 2)

const word = (v) => (v > 0.99 ? 'agree' : v < -0.99 ? 'disagree' : 'no pattern')

export default function EntangleTable() {
  const [showTest, setShowTest] = useState(false)

  return (
    <div className="fig5-panel fig-tab5">
      <div className="fig5-chips" role="group" aria-label="What to show">
        <button
          type="button"
          className={`fig5-chip${!showTest ? ' is-active' : ''}`}
          onClick={() => setShowTest(false)}
        >
          What you would see
        </button>
        <button
          type="button"
          className={`fig5-chip${showTest ? ' is-active' : ''}`}
          onClick={() => setShowTest(true)}
        >
          The product test
        </button>
      </div>

      <table className="fig5-table fig-tab5-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            {showTest ? (
              <>
                <th scope="col">αδ − βγ</th>
                <th scope="col">Factors?</th>
                <th scope="col">Entangled</th>
              </>
            ) : (
              <>
                <th scope="col">A alone</th>
                <th scope="col">|r| each</th>
                <th scope="col">Both asked 0 or 1</th>
                <th scope="col">Both asked + or −</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const cn = concurrence(row.psi)
            const ent = cn > 1e-9
            const len = blochLength(row.psi, 'A')
            // P(A reads 0) is the two amplitudes where the left digit is 0.
            const p0 = abs2(row.psi[0]) + abs2(row.psi[1])
            return (
              <tr key={row.label} className={ent ? 'is-entangled' : ''}>
                <th scope="row">{row.label}</th>
                {showTest ? (
                  <>
                    <td>{fmt4(crossTerm(row.psi))}</td>
                    <td>{ent ? 'no' : 'yes'}</td>
                    <td className="is-key">{cn.toFixed(2)}</td>
                  </>
                ) : (
                  <>
                    <td>{p0 > 0.99 ? 'always 0' : p0 < 0.01 ? 'always 1' : 'fifty fifty'}</td>
                    <td className={len < 0.01 ? 'is-key' : ''}>{len.toFixed(2)}</td>
                    <td>{word(correlation(row.psi, Z, Z))}</td>
                    <td>{word(correlation(row.psi, X, X))}</td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig5-verdict">
        {showTest
          ? 'One number decides it. Zero means the pair really is two qubits, and any other value, positive or negative, means it is not. The Entangled column is twice its size, so the four Bell states read 1.00, the most two qubits can have.'
          : 'Compare |++⟩ with Φ+. Both give fifty fifty on each qubit, so nothing about one qubit alone can tell them apart. The last two columns can, and so can the |r| column.'}
      </p>
    </div>
  )
}
