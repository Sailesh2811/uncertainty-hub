import { useState } from 'react'
import { circuitOf, run, allStates } from './registerMath.js'
import { DISTRIBUTE, DECODE, MESSAGES, messageFor, readWires } from './superdense.js'

/**
 * Fig. — how Bob actually reads a Bell state, one gate at a time.
 *
 * Chapter 5 said the four Bell states are orthogonal so Bob can tell them
 * apart. That is true and it is an existence claim, not a procedure, and a
 * reader who stops there cannot build the thing.
 *
 * The procedure is short and it is the nicest idea in the protocol: Bob runs
 * the circuit that made the pair, backwards. CNOT and H are each their own
 * inverse, so undoing them turns the four Bell states into the four ordinary
 * basis states, which any readout can separate. There is no exotic joint
 * measurement anywhere. Bob unbuilds the pair and then looks at two wires.
 *
 * The entanglement meter is the thing to watch. It is full while the pair is
 * a Bell state and drops to zero the moment the CNOT lands, and after that
 * point the two wires carry one classical bit each.
 */

const STAGES = [
  { label: 'Bob receives', note: 'He now holds both halves. The pair is in one of the four Bell states and neither wire alone says which.' },
  { label: 'CNOT q0 to q1', note: 'The entangling gate, run backwards. This is where the pair comes apart: the two live bars now share their first digit, which is q1, so q1 is already an ordinary bit.' },
  { label: 'H on q0', note: 'The last undo. Now q0 is an ordinary bit too, and both wires are certain.' },
  { label: 'Read both wires', note: 'Two classical bits, with no randomness left anywhere. q0 is the first bit of the message and q1 is the second.' },
]

/**
 * Flip the whole state's sign if its leading amplitude is negative.
 *
 * Message 11 is encoded with Z then X, which leaves the decoded state as
 * −|11⟩. That minus sign is a global phase: chapter 1 established it is
 * unobservable, and nothing in this figure depends on it. Drawn as a red
 * "negative" bar it suggests message 11 is special in a way it is not, so it
 * is normalised away. Relative signs between terms survive untouched, which is
 * what the middle stages of the decoder are actually showing.
 */
function normalisePhase(states) {
  const lead = states.find((s) => s.prob > 1e-9)
  if (!lead || lead.amp.re >= -1e-9) return states
  return states.map((s) => ({ ...s, amp: { re: -s.amp.re, im: -s.amp.im } }))
}

export default function BellDecoder() {
  const [bits, setBits] = useState('11')
  const [stage, setStage] = useState(3)

  const msg = messageFor(bits)
  const applied = DECODE.slice(0, Math.min(stage, 2))
  const result = run(circuitOf(2, [...DISTRIBUTE, ...msg.gates, ...applied]))
  const states = normalisePhase(allStates(result, 2))
  const live = states.filter((s) => s.prob > 1e-9)
  const certain = live.length === 1
  const read = certain ? readWires(live[0].index) : null

  return (
    <div className="fig6-panel fig-dec">
      <div className="fig6-chips">
        <span className="fig6-label is-inline">Alice sent</span>
        {MESSAGES.map((m) => (
          <button
            key={m.bits}
            type="button"
            className={`fig6-chip${m.bits === bits ? ' is-active' : ''}`}
            onClick={() => setBits(m.bits)}
          >
            {m.bits}
          </button>
        ))}
      </div>

      <ol className="fig-dec-stages">
        {STAGES.map((s, i) => (
          <li key={s.label}>
            <button
              type="button"
              className={`fig-dec-stage${i === stage ? ' is-current' : ''}${i < stage ? ' is-done' : ''}`}
              onClick={() => setStage(i)}
            >
              {s.label}
            </button>
          </li>
        ))}
      </ol>

      <div className="fig5-amps fig-dec-amps">
        {states.map((s) => (
          <div className="fig5-amp" key={s.label}>
            <span className="fig5-amp-ket">|{s.label}⟩</span>
            <span className="fig5-amp-bar">
              <span
                className={`fig5-amp-fill${s.amp.re < -0.01 ? ' is-neg' : ''}`}
                style={{ height: `${s.prob * 100}%` }}
              />
            </span>
            <span className="fig5-amp-val">{s.amp.re.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="fig-dec-wires">
        {[0, 1].map((q) => (
          <div className={`fig-dec-wire${certain ? ' is-settled' : ''}`} key={q}>
            <span className="fig6-label is-inline">q{q}</span>
            <b>{certain ? read[q] : '?'}</b>
            <em>{certain ? (q === 0 ? 'first bit' : 'second bit') : 'still undecided'}</em>
          </div>
        ))}
      </div>

      <p className="fig6-note">{STAGES[stage].note}</p>

      <p className={`fig6-verdict${stage === 3 && read === bits ? ' is-on' : ''}`}>
        {stage === 3 && read === bits
          ? `Bob reads ${read}, which is exactly what Alice chose, and there was no randomness anywhere in the last step. The decoder is the circuit that made the pair, run in reverse.`
          : 'Step through and watch the four bars. Two of them are live while the pair is entangled, and only the last gate leaves a single one standing.'}
      </p>

      <p className="fig6-note">
        Read the wires, not the label. The ket writes q1 first, so the state
        |10⟩ means q0 = 0 and q1 = 1, which is the message 01.
      </p>
    </div>
  )
}
