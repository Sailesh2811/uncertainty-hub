import { useState } from 'react'
import { GATES, KETP, apply, probs, ket, name } from './gateMath.js'

/**
 * Fig. — the gate you cannot see, and the gate that makes it visible.
 *
 * Z applied to |+⟩ produces |−⟩. Measured straight away, the two are
 * indistinguishable: 50/50 either way, forever, at any number of shots. So the
 * figure shows the measurement panels first, side by side and identical, and
 * lets the reader sit with the apparent conclusion that Z did nothing.
 *
 * Then the reveal. Press the H button and the same two states, run through one
 * more gate, separate completely: one is a certain 0 and the other is a
 * certain 1. Nothing about the states changed at the reveal. The reader was
 * simply asking a different question, and the sign had been there the whole
 * time.
 *
 * The staging is the pedagogy. Printing both panels at once would let a reader
 * skip straight to the answer and never form the wrong belief that the answer
 * corrects.
 */

function Panel({ label, psi, revealed }) {
  const shown = revealed ? apply(GATES.H, psi) : psi
  const [p0, p1] = probs(shown)
  const alias = name(psi)

  return (
    <div className="fig-pf-panel">
      <p className="fig-pf-label">{label}</p>
      <p className="fig-pf-ket">
        {ket(psi)}
        {alias && <em>{alias}</em>}
      </p>
      <div className="fig-pf-bars">
        {[p0, p1].map((p, i) => (
          <div className="fig-pf-bar-row" key={i}>
            <span className="fig-pf-bar-key">{i}</span>
            <span className="fig-pf-bar-track">
              <span
                className={`fig-pf-bar-fill${revealed ? ' is-revealed' : ''}`}
                style={{ width: `${p * 100}%` }}
              />
            </span>
            <span className="fig-pf-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <p className="fig-pf-caption">
        {revealed ? 'Measured after one H' : 'Measured immediately'}
      </p>
    </div>
  )
}

export default function PhaseFlip() {
  const [revealed, setRevealed] = useState(false)
  const before = KETP
  const after = apply(GATES.Z, before)

  return (
    <div className="fig-pf">
      <div className="fig-pf-panels">
        <Panel label="No gate" psi={before} revealed={revealed} />
        <Panel label="After Z" psi={after} revealed={revealed} />
      </div>

      <button
        type="button"
        className="fig-pf-reveal"
        onClick={() => setRevealed((v) => !v)}
        aria-pressed={revealed}
      >
        {revealed ? 'Measure them straight away again' : 'Now put one H in front of the measurement'}
      </button>

      <p className={`fig-pf-verdict${revealed ? ' is-revealed' : ''}`}>
        {revealed
          ? 'Two states that were identical to a measurement are now a certain 0 and a certain 1. The sign was always there. The first measurement was just not asking about it.'
          : 'Identical, to any number of shots. This is why a reader is entitled to suspect that Z does nothing. Press the button and watch that suspicion break.'}
      </p>
    </div>
  )
}
