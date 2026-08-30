import { useState } from 'react'
import { c, KET0, KET1, KETP, KETM, probs, fmt } from './gateMath.js'

/**
 * Fig. — a superposition is one arrow, not two boxes.
 *
 * The sentence "the qubit is 0 and 1 at the same time" survives every attempt
 * to argue it away in prose, because prose has no picture to replace it with.
 * This figure supplies the replacement. Every state on offer, including the
 * two boring ones, is drawn as a single arrow in a plane whose two axes are
 * |0> and |1>. Picking |0> does not make one of two boxes light up. It swings
 * the same arrow onto the horizontal axis.
 *
 * That is also why the basis states are in the list. A reader who only ever
 * sees superpositions demonstrated with |+> concludes that superposition is a
 * separate mode a qubit can be switched into. Showing |0> in the same frame,
 * with beta = 0 written out, says the true thing instead: every state is two
 * amplitudes, and the familiar ones are where one of them happens to be zero.
 */

const CHOICES = [
  {
    id: '|0⟩',
    psi: KET0,
    line: 'Both amplitudes are still there. The |1⟩ one is zero, which is what makes this outcome impossible rather than unlikely.',
  },
  {
    id: '|1⟩',
    psi: KET1,
    line: 'The mirror image. Nothing about the description changed, only which of the two numbers is zero.',
  },
  {
    id: '|+⟩',
    psi: KETP,
    line: 'The even superposition. One arrow at 45 degrees, not two arrows and not a qubit that has not made up its mind.',
  },
  {
    id: '|−⟩',
    psi: KETM,
    line: 'Same two probabilities as |+⟩, opposite sign on the second amplitude. A different arrow, and later a different answer.',
  },
  {
    id: 'biased',
    psi: [c(Math.sqrt(0.8)), c(Math.sqrt(0.2))],
    line: 'Superposition does not have to be even. This one leans hard towards 0 and is still a single state.',
  },
]

export default function OneStateTwoNumbers() {
  const [pick, setPick] = useState('|+⟩')
  const choice = CHOICES.find((s) => s.id === pick)
  const [a, b] = choice.psi
  const [p0, p1] = probs(choice.psi)
  const superposed = Math.abs(a.re) > 1e-9 && Math.abs(b.re) > 1e-9

  // The origin sits low and left, but not on the floor: |−⟩ has a negative
  // |1⟩ amplitude and its arrow has to have somewhere to point. Room below the
  // axis is the whole reason the frame is laid out this way.
  const ox = 40
  const oy = 112
  const len = 84
  const tip = { x: ox + a.re * len, y: oy - b.re * len }

  return (
    <div className="fig3-panel fig-ost">
      <div className="fig3-chips" role="group" aria-label="State">
        {CHOICES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig3-chip${s.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(s.id)}
          >
            {s.id}
          </button>
        ))}
      </div>

      <div className="fig-ost-body">
        <svg viewBox="0 0 210 200" role="img" aria-label={`The state drawn as one arrow, ${pick}`}>
          <line className="fig3-axis" x1={ox} y1={oy} x2={ox + 122} y2={oy} />
          <line className="fig3-axis" x1={ox} y1={oy} x2={ox} y2={oy - 100} />
          <line className="fig3-axis is-faint" x1={ox} y1={oy} x2={ox} y2={oy + 74} />
          <text className="fig3-axis-label" x={ox + 128} y={oy + 4}>|0⟩</text>
          <text className="fig3-axis-label" x={ox + 7} y={oy - 104}>|1⟩</text>

          {/* The unit circle. Every legal state sits on it, which is the Born
              rule drawn rather than stated. */}
          <path
            className="fig-ost-circle"
            d={`M ${ox + len} ${oy} A ${len} ${len} 0 0 0 ${ox} ${oy - len} `
              + `M ${ox + len} ${oy} A ${len} ${len} 0 0 1 ${ox} ${oy + len}`}
          />

          <line className="fig-ost-drop" x1={tip.x} y1={tip.y} x2={tip.x} y2={oy} />
          <line className="fig-ost-drop" x1={tip.x} y1={tip.y} x2={ox} y2={tip.y} />
          <line className="fig-ost-arrow" x1={ox} y1={oy} x2={tip.x} y2={tip.y} />
          <circle className="fig-ost-tip" cx={tip.x} cy={tip.y} r="5" />
          <text className="fig-ost-ket" x={tip.x + 9} y={tip.y - 6}>{pick === 'biased' ? '|ψ⟩' : pick}</text>
        </svg>

        <div className="fig-ost-read">
          <dl className="fig3-readout">
            <div>
              <dt>α, the |0⟩ amplitude</dt>
              <dd>{fmt(a)}</dd>
            </div>
            <div>
              <dt>β, the |1⟩ amplitude</dt>
              <dd>{fmt(b)}</dd>
            </div>
            <div>
              <dt>P(0) = α²</dt>
              <dd>{p0.toFixed(2)}</dd>
            </div>
            <div>
              <dt>P(1) = β²</dt>
              <dd>{p1.toFixed(2)}</dd>
            </div>
          </dl>

          <p className={`fig3-flag${superposed ? ' is-on' : ''}`}>
            {superposed
              ? 'In superposition: both amplitudes are non zero.'
              : 'Not in superposition: one amplitude is exactly zero.'}
          </p>

          <p className="fig3-verdict">{choice.line}</p>
        </div>
      </div>

      <p className="fig-ost-count">
        Arrows drawn so far: <b>one</b>, for every state in the list.
      </p>
    </div>
  )
}
