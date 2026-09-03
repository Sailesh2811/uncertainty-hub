import { useState } from 'react'
import { circuitOf, run, populated } from './registerMath.js'
import { DISTRIBUTE, MESSAGES, messageFor } from './superdense.js'

/**
 * Fig. — who holds what, and when.
 *
 * Almost every wrong intuition about this protocol is a timing mistake. People
 * picture Alice cramming two bits into a qubit and sending it, which is
 * impossible, because they have collapsed three separate moments into one.
 *
 * So the figure is a clock rather than a circuit. The pair is made and split
 * up first, possibly months earlier and certainly before Alice knows what she
 * wants to say. Then the message exists. Then one qubit travels. Reading the
 * three phases in order is most of the understanding.
 *
 * The last column is the one that does the work: it tracks how many qubits
 * each party is holding. Bob has one from the very beginning, which is the
 * fact the "two bits in one qubit" summary leaves out.
 */

const PHASES = [
  {
    id: 'before',
    label: 'Long before',
    title: 'The pair is made and split up',
    alice: 1,
    bob: 1,
    inTransit: 0,
    note: 'A Bell pair is created somewhere and one half goes to each of them. This can happen at any quiet moment: nobody yet knows what the message will be, and no information exists to send.',
  },
  {
    id: 'decide',
    label: 'Later',
    title: 'Alice decides on two bits',
    alice: 1,
    bob: 1,
    inTransit: 0,
    note: 'The message exists now, and it exists only in Alice\'s head. Nothing has been transmitted and Bob\'s qubit has not changed in any way he could detect.',
  },
  {
    id: 'encode',
    label: 'A moment later',
    title: 'Alice applies one gate to her own qubit',
    alice: 1,
    bob: 1,
    inTransit: 0,
    note: 'She touches only her half. The pair as a whole is now in a different Bell state, but Bob still cannot tell: his own qubit reads a fair coin exactly as before.',
  },
  {
    id: 'send',
    label: 'The transmission',
    title: 'One qubit crosses the room',
    alice: 0,
    bob: 1,
    inTransit: 1,
    note: 'This is the entire communication. One physical qubit, once. If someone intercepts it here they learn nothing, which is part 06.',
  },
  {
    id: 'decode',
    label: 'Finally',
    title: 'Bob holds both halves and reads them',
    alice: 0,
    bob: 2,
    inTransit: 0,
    note: 'Only now are the two halves in the same place, and only now can the message be read. Bob runs the decoder and gets both bits with certainty.',
  },
]

export default function Timeline() {
  const [step, setStep] = useState(0)
  const [bits, setBits] = useState('01')

  const phase = PHASES[step]
  const msg = messageFor(bits)
  const encoded = step >= 2

  const state = run(circuitOf(2, encoded ? [...DISTRIBUTE, ...msg.gates] : DISTRIBUTE))
  const terms = populated(state, 2)

  return (
    <div className="fig6-panel fig-tl">
      <div className="fig6-chips">
        <span className="fig6-label is-inline">Message</span>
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

      <ol className="fig-tl-steps">
        {PHASES.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              className={`fig-tl-step${i === step ? ' is-current' : ''}${i < step ? ' is-done' : ''}`}
              onClick={() => setStep(i)}
            >
              <em>{p.label}</em>
              <b>{p.title}</b>
            </button>
          </li>
        ))}
      </ol>

      <div className="fig-tl-holds">
        {[
          { who: 'Alice holds', n: phase.alice },
          { who: 'In transit', n: phase.inTransit },
          { who: 'Bob holds', n: phase.bob },
        ].map((h) => (
          <div key={h.who} className={`fig-tl-hold${h.n > 0 ? ' is-full' : ''}`}>
            <p className="fig6-label">{h.who}</p>
            <p className="fig-tl-count">
              {Array.from({ length: h.n }, (_, i) => <span key={i} className="fig-tl-dot" />)}
              {h.n === 0 && <em>nothing</em>}
            </p>
          </div>
        ))}
      </div>

      <p className="fig-tl-state">
        The pair is {encoded ? msg.bell : 'Φ+'}:{' '}
        {terms.map((t) => `${t.amp.re.toFixed(2)} |${t.label}⟩`).join('  +  ').replace(/\+\s+-/g, '−  ')}
      </p>

      <p className="fig6-note">{phase.note}</p>

      <p className={`fig6-verdict${step === PHASES.length - 1 ? ' is-on' : ''}`}>
        {step === PHASES.length - 1
          ? 'Count what crossed the room over the whole story: two qubits, one at each end of the timeline. Two qubits carried two bits, and the useful part is that the first one was sent before the message existed.'
          : 'Step through the phases and watch the last row. Bob is holding a qubit from the very first moment, long before anything is sent.'}
      </p>
    </div>
  )
}
