import { useState } from 'react'
import { KET0, KET1, KETP, KETM, abs2, cmul, cadd } from './gateMath.js'

/**
 * Fig. — superposition is a statement about the question, not about the qubit.
 *
 * A reader who has got this far believes |+⟩ is "in superposition" and |0⟩ is
 * not, full stop, as though it were a property stamped on the state. It is
 * not. Written in the 0/1 basis, |+⟩ has two non zero amplitudes. Written in
 * the +/− basis it has exactly one, and |0⟩ is the one with two.
 *
 * The figure makes the reader change the question rather than the state, which
 * is the only arrangement in which that lands. Same three states down the
 * side, two buttons at the top, and the word "superposition" moves from one
 * row to another when the button is pressed.
 *
 * This matters beyond the vocabulary. Measuring in a different basis is a real
 * operation on real hardware, and it is what the previous figures were quietly
 * doing whenever they put an H in front of a measurement.
 */

const BASES = [
  {
    id: 'z',
    label: 'Ask "0 or 1?"',
    outcomes: [
      { label: '0', v: KET0 },
      { label: '1', v: KET1 },
    ],
    note: 'The standard question, and the one every measurement in this course asks unless it says otherwise.',
  },
  {
    id: 'x',
    label: 'Ask "+ or −?"',
    outcomes: [
      { label: '+', v: KETP },
      { label: '−', v: KETM },
    ],
    note: 'The same hardware, with one H applied first. On a real machine that is how this question is asked.',
  },
]

const STATES = [
  { label: '|0⟩', v: KET0 },
  { label: '|1⟩', v: KET1 },
  { label: '|+⟩', v: KETP },
  { label: '|−⟩', v: KETM },
]

/** |<phi|psi>|², the chance that asking gives that answer. */
function overlap(basisVec, psi) {
  const ip = cadd(
    cmul({ re: basisVec[0].re, im: -basisVec[0].im }, psi[0]),
    cmul({ re: basisVec[1].re, im: -basisVec[1].im }, psi[1]),
  )
  return abs2(ip)
}

export default function BasisChoice() {
  const [pick, setPick] = useState('z')
  const basis = BASES.find((b) => b.id === pick)

  return (
    <div className="fig3-panel fig-basis">
      <div className="fig3-chips" role="group" aria-label="Which question to ask">
        {BASES.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`fig3-chip${b.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(b.id)}
          >
            {b.label}
          </button>
        ))}
      </div>

      <table className="fig3-table fig-basis-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            <th scope="col">P({basis.outcomes[0].label})</th>
            <th scope="col">P({basis.outcomes[1].label})</th>
            <th scope="col">In superposition?</th>
          </tr>
        </thead>
        <tbody>
          {STATES.map((s) => {
            const pa = overlap(basis.outcomes[0].v, s.v)
            const pb = overlap(basis.outcomes[1].v, s.v)
            const spread = pa > 0.001 && pb > 0.001
            return (
              <tr key={s.label} className={spread ? 'is-spread' : ''}>
                <th scope="row">{s.label}</th>
                <td>{pa.toFixed(2)}</td>
                <td>{pb.toFixed(2)}</td>
                <td className="is-key">{spread ? 'yes' : 'no, this answer is certain'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig3-note">{basis.note}</p>

      <p className="fig3-verdict">
        Press the other button and the answers in the last column swap over. The
        four states never changed. Superposition means the state does not line
        up with the question you decided to ask, and every state lines up with
        some question.
      </p>
    </div>
  )
}
