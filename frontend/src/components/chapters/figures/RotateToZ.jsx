import { useState } from 'react'
import { c, KET0, KET1, KETP, KETM } from './gateMath.js'
import { BASES, distribution } from './measureMath.js'

/**
 * Fig. — every measurement is a Z measurement, with a rotation in front.
 *
 * "You can measure in any basis" is true and, said on its own, sounds like a
 * setting on a machine. It is not. A superconducting chip has one readout and
 * it answers one question, which is whether the qubit is 0 or 1. Anything else
 * is arranged by turning the question you want onto that one first.
 *
 * That turns an abstract idea into a concrete instruction the reader can carry
 * into the sandbox: to measure X, put an H in front of the measurement. It is
 * also the explanation for a pattern they have now seen in three chapters
 * without being told what it was.
 *
 * The two columns are the same experiment described two ways, and they agree
 * exactly, because they are the same experiment.
 */

const STATES = [
  { label: '|0⟩', psi: KET0 },
  { label: '|1⟩', psi: KET1 },
  { label: '|+⟩', psi: KETP },
  { label: '|−⟩', psi: KETM },
  { label: '|+i⟩', psi: [c(Math.SQRT1_2), c(0, Math.SQRT1_2)] },
]

export default function RotateToZ() {
  const [stateId, setStateId] = useState('|+⟩')
  const [basisId, setBasisId] = useState('x')

  const state = STATES.find((s) => s.label === stateId)
  const basis = BASES[basisId]
  const probs = distribution(basis.vectors, state.psi)

  return (
    <div className="fig4-panel fig-rot">
      <div className="fig-rot-pickers">
        <div>
          <p className="fig4-label">State</p>
          <div className="fig4-chips">
            {STATES.map((s) => (
              <button
                key={s.label}
                type="button"
                className={`fig4-chip${s.label === stateId ? ' is-active' : ''}`}
                onClick={() => setStateId(s.label)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="fig4-label">Basis you want</p>
          <div className="fig4-chips">
            {Object.values(BASES).map((b) => (
              <button
                key={b.id}
                type="button"
                className={`fig4-chip${b.id === basisId ? ' is-active' : ''}`}
                onClick={() => setBasisId(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="fig-rot-lanes">
        <div className="fig-rot-lane">
          <p className="fig4-label">What you write</p>
          <ol className="fig-rot-track">
            <li className="fig-rot-node">{stateId}</li>
            <li className="fig-rot-node is-meas">measure in {basis.label}</li>
          </ol>
          <p className="fig4-note">The instruction, as a physicist would state it.</p>
        </div>

        <div className="fig-rot-lane is-real">
          <p className="fig4-label">What the machine runs</p>
          <ol className="fig-rot-track">
            <li className="fig-rot-node">{stateId}</li>
            {basis.pre.map((g) => (
              <li key={g} className="fig-rot-node is-gate">{g}</li>
            ))}
            <li className="fig-rot-node is-meas">measure in Z</li>
          </ol>
          <p className="fig4-note">
            {basis.pre.length === 0
              ? 'Nothing in front, because Z is the question the readout already asks.'
              : `${basis.preLabel} turns the ${basis.label} answers onto the Z answers, then the ordinary readout runs.`}
          </p>
        </div>
      </div>

      <div className="fig4-bars">
        {probs.map((p, i) => (
          <div className="fig4-bar-row" key={i}>
            <span className="fig4-bar-key">{basis.outcomes[i]}</span>
            <span className="fig4-bar-track">
              <span className="fig4-bar-fill" style={{ width: `${p * 100}%` }} />
            </span>
            <span className="fig4-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <table className="fig4-table fig-rot-table">
        <thead>
          <tr>
            <th scope="col">To measure in</th>
            <th scope="col">Put this in front</th>
            <th scope="col">Then read Z, and call 0</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(BASES).map((b) => (
            <tr key={b.id} className={b.id === basisId ? 'is-certain' : ''}>
              <th scope="row">{b.label}</th>
              <td>{b.preLabel}</td>
              <td className="is-key">{b.outcomes[0]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig4-verdict">
        Three rows, one readout. This is one reason an H keeps appearing in
        front of a measurement in this course: here the H changes the question,
        rather than doing a step of the computation.
      </p>
    </div>
  )
}
