import { useState } from 'react'
import { GATES, KET0, KET1, KETP, apply, probs, ket, name } from './gateMath.js'

/**
 * Fig. — X on three different inputs, and the input that it does nothing to.
 *
 * Almost every treatment introduces X as "the quantum NOT gate", and almost
 * every reader then carries the belief that X flips the answer. It does not.
 * It swaps two amplitudes, and if the two amplitudes are equal, swapping them
 * is a no-op. |+⟩ goes in and |+⟩ comes out.
 *
 * That case is the entire reason this figure exists, so it is the third tab
 * rather than a footnote, and the panel says out loud when nothing changed.
 * A reader who has watched X leave a state untouched will never again write
 * "X flips the qubit" and mean it.
 */

const INPUTS = [
  { id: '0', label: '|0⟩', psi: KET0, note: 'A basis state. Here X really does look like a classical NOT.' },
  { id: '1', label: '|1⟩', psi: KET1, note: 'The other basis state, and the same story running the other way.' },
  { id: 'p', label: '|+⟩', psi: KETP, note: 'Both amplitudes are equal, so swapping them changes nothing at all.' },
]

function Column({ title, psi }) {
  const [p0, p1] = probs(psi)
  return (
    <div className="fig-flip-col">
      <p className="fig-flip-col-title">{title}</p>
      <p className="fig-flip-ket">{ket(psi)}</p>
      <div className="fig-flip-bars">
        {[p0, p1].map((p, i) => (
          <div className="fig-flip-bar-row" key={i}>
            <span className="fig-flip-bar-key">{i}</span>
            <span className="fig-flip-bar-track">
              <span className="fig-flip-bar-fill" style={{ width: `${p * 100}%` }} />
            </span>
            <span className="fig-flip-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function BitFlip() {
  const [pick, setPick] = useState('p')
  const input = INPUTS.find((i) => i.id === pick)
  const out = apply(GATES.X, input.psi)
  const unchanged = name(out) === name(input.psi)

  return (
    <div className="fig-flip">
      <div className="fig-flip-tabs" role="tablist" aria-label="Input state">
        {INPUTS.map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            aria-selected={i.id === pick}
            className={`fig-flip-tab${i.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(i.id)}
          >
            {i.label}
          </button>
        ))}
      </div>

      <div className="fig-flip-pair">
        <Column title="Before" psi={input.psi} />
        <div className="fig-flip-arrow" aria-hidden="true">
          <span>X</span>
        </div>
        <Column title="After" psi={out} />
      </div>

      <p className={`fig-flip-verdict${unchanged ? ' is-null' : ''}`}>
        {unchanged
          ? 'Nothing moved. X swapped two numbers that were already the same, so the state that came out is the state that went in. |+⟩ is an eigenstate of X.'
          : input.note}
      </p>
    </div>
  )
}
