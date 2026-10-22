import { useState } from 'react'
import { c, KET0, KET1, KETP, KETM, fmt, ket } from './gateMath.js'
import { BASES, ip, born } from './measureMath.js'

/**
 * Fig. — a measurement is a question, and a question is a list of answers.
 *
 * Chapter 1 taught the Born rule as |alpha|^2 and chapter 3 showed that the
 * answer changes when the question does. Neither of them wrote down the rule
 * in the form that makes the basis visible, and a reader who only ever squares
 * alpha has no way to compute anything about a measurement that is not the
 * usual one.
 *
 * So this figure shows the overlap being taken. The two answers the chosen
 * basis can give are listed as states, the inner product with each is written
 * out, and the square of it is the probability. Picking Z reproduces the
 * familiar |alpha|^2 exactly, which is the point: the general rule is not a
 * harder rule, it is the same rule with the question written down.
 */

const STATES = [
  { label: '|0⟩', psi: KET0 },
  { label: '|1⟩', psi: KET1 },
  { label: '|+⟩', psi: KETP },
  { label: '|−⟩', psi: KETM },
  { label: 'biased', psi: [c(Math.sqrt(0.8)), c(Math.sqrt(0.2))] },
]

export default function TheQuestion() {
  const [stateId, setStateId] = useState('|+⟩')
  const [basisId, setBasisId] = useState('z')

  const state = STATES.find((s) => s.label === stateId)
  const basis = BASES[basisId]
  const rows = basis.vectors.map((v, i) => ({
    answer: basis.outcomes[i],
    amp: ip(v, state.psi),
    p: born(v, state.psi),
  }))
  const certain = rows.some((r) => r.p > 0.999)

  return (
    <div className="fig4-panel fig-q">
      <div className="fig-q-pickers">
        <div>
          <p className="fig4-label">The state</p>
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
          <p className="fig4-label">The question</p>
          <div className="fig4-chips">
            {Object.values(BASES).map((b) => (
              <button
                key={b.id}
                type="button"
                className={`fig4-chip${b.id === basisId ? ' is-active' : ''}`}
                onClick={() => setBasisId(b.id)}
              >
                {b.question}
              </button>
            ))}
          </div>
        </div>
      </div>

      <table className="fig4-table">
        <thead>
          <tr>
            <th scope="col">Answer</th>
            <th scope="col">Its state</th>
            <th scope="col">Amplitude ⟨answer|ψ⟩</th>
            <th scope="col">Squared</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.answer} className={r.p > 0.999 ? 'is-certain' : ''}>
              <th scope="row">{r.answer}</th>
              <td>{ket(basis.vectors[i])}</td>
              <td>{fmt(r.amp)}</td>
              <td className="is-key">{r.p.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="fig4-bars">
        {rows.map((r) => (
          <div className="fig4-bar-row" key={r.answer}>
            <span className="fig4-bar-key">{r.answer}</span>
            <span className="fig4-bar-track">
              <span className="fig4-bar-fill" style={{ width: `${r.p * 100}%` }} />
            </span>
            <span className="fig4-bar-val">{r.p.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <p className={`fig4-verdict${certain ? ' is-on' : ''}`}>
        {basisId === 'z'
          ? 'In the Z basis the two answers are |0⟩ and |1⟩, so the two overlaps are just α and β and the rule reduces to the one from the first lesson.'
          : certain
            ? `This state is one of the two answers this question can give, so the result is certain. Nothing was done to the qubit: the same state read in Z is a coin flip.`
            : 'The two answers are no longer |0⟩ and |1⟩, so the overlaps are combinations of α and β. That is the whole of the general rule.'}
      </p>
    </div>
  )
}
