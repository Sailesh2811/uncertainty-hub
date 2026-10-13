import { useState } from 'react'
import { c, KET0, KET1, KETP, KETM } from './gateMath.js'
import { BASES, distribution } from './measureMath.js'

/**
 * Fig. — every state in the chapter against every question in the chapter.
 *
 * The closing table has one job, which is to make "certainty belongs to a
 * state and a basis together" something the reader can see rather than
 * something they were told. Read down a column and the same question gives
 * certainty to two states and a coin flip to the rest. Read across a row and
 * the same state is certain about one question and blind to the others.
 *
 * Every cell that is certain is marked, so the pattern is visible at a glance:
 * exactly two certain cells per column, exactly one per row, and no state
 * anywhere that is certain about everything.
 */

const STATES = [
  { label: '|0⟩', psi: KET0 },
  { label: '|1⟩', psi: KET1 },
  { label: '|+⟩', psi: KETP },
  { label: '|−⟩', psi: KETM },
  { label: '|+i⟩', psi: [c(Math.SQRT1_2), c(0, Math.SQRT1_2)] },
  { label: '|−i⟩', psi: [c(Math.SQRT1_2), c(0, -Math.SQRT1_2)] },
]

const ORDER = ['z', 'x', 'y']

export default function MeasureTable() {
  const [showAfter, setShowAfter] = useState(false)

  return (
    <div className="fig4-panel fig-tab">
      <div className="fig4-chips" role="group" aria-label="What to show">
        <button
          type="button"
          className={`fig4-chip${!showAfter ? ' is-active' : ''}`}
          onClick={() => setShowAfter(false)}
        >
          What you get
        </button>
        <button
          type="button"
          className={`fig4-chip${showAfter ? ' is-active' : ''}`}
          onClick={() => setShowAfter(true)}
        >
          What is left afterwards
        </button>
      </div>

      <table className="fig4-table fig-tab-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            {ORDER.map((id) => (
              <th scope="col" key={id}>{BASES[id].question}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {STATES.map((s) => (
            <tr key={s.label}>
              <th scope="row">{s.label}</th>
              {ORDER.map((id) => {
                const basis = BASES[id]
                const [pa, pb] = distribution(basis.vectors, s.psi)
                const certain = pa > 0.999 || pb > 0.999
                const answer = pa > pb ? basis.outcomes[0] : basis.outcomes[1]
                return (
                  <td key={id} className={certain ? 'is-key' : ''}>
                    {showAfter
                      ? certain
                        ? `stays ${s.label}`
                        : `${basis.outcomes[0]} or ${basis.outcomes[1]}, and it becomes whichever`
                      : certain
                        ? `${answer}, always`
                        : `${pa.toFixed(2)} / ${pb.toFixed(2)}`}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig4-verdict">
        {showAfter
          ? 'A measurement that was certain leaves the state alone. Every other measurement replaces it with the answer, which is why the middle measurement of a Z, X, Z chain is not a peek but a rewrite.'
          : 'Two certain cells in each column and one in each row. No row is certain everywhere, so there is no state that answers every question, and no question that every state can answer.'}
      </p>
    </div>
  )
}
