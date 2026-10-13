import { useState } from 'react'
import { GATES, KET0, apply, probs, ket, name } from './gateMath.js'

/**
 * Fig. — the same three gates, in two orders, giving opposite certainties.
 *
 * Non-commutativity is usually demonstrated with a pair like HX against XH,
 * which produces |+⟩ and |−⟩. Those are genuinely different states and the
 * demonstration is correct, and it is also useless to a beginner, because the
 * only visible readout, the probabilities, is 50/50 on both sides. The reader
 * looks at two identical charts and is told to believe a difference.
 *
 * Three gates fix it. H Z H is X, so the left lane ends on a certain 1. Z H H
 * is just Z, so the right lane ends where it started, on a certain 0. Same
 * gates, same qubit, one swap in the order, and the outcome goes from never
 * zero to always zero. That is a difference the reader can see without being
 * asked to trust anything.
 *
 * The lanes step together under one control so the divergence is watched
 * rather than reported: after gate one they already disagree, and the reader
 * can point at where it happened.
 */

const LANES = [
  { id: 'a', title: 'H, then Z, then H', seq: ['H', 'Z', 'H'] },
  { id: 'b', title: 'Z, then H, then H', seq: ['Z', 'H', 'H'] },
]

function states(seq, upto) {
  const out = [KET0]
  for (let i = 0; i < upto; i += 1) out.push(apply(GATES[seq[i]], out[out.length - 1]))
  return out
}

function Lane({ lane, step }) {
  const chain = states(lane.seq, step)
  const psi = chain[chain.length - 1]
  const [p0, p1] = probs(psi)
  const alias = name(psi)
  const certain = p0 > 0.999 || p1 > 0.999

  return (
    <div className="fig-om-lane">
      <p className="fig-om-lane-title">{lane.title}</p>
      <ol className="fig-om-track">
        <li className="fig-om-node is-start">|0⟩</li>
        {lane.seq.map((g, i) => (
          <li
            key={`${g}-${i}`}
            className={`fig-om-node${i < step ? ' is-done' : ''}${i === step - 1 ? ' is-current' : ''}`}
          >
            {g}
          </li>
        ))}
      </ol>

      <p className="fig-om-ket">
        {ket(psi)}
        {alias && <span className="fig-om-alias">{alias}</span>}
      </p>

      <div className="fig-om-bars">
        {[p0, p1].map((p, i) => (
          <div className="fig-om-bar-row" key={i}>
            <span className="fig-om-bar-key">{i}</span>
            <span className="fig-om-bar-track">
              <span className="fig-om-bar-fill" style={{ width: `${p * 100}%` }} />
            </span>
            <span className="fig-om-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <p className={`fig-om-lane-note${certain && step === 3 ? ' is-certain' : ''}`}>
        {step === 3
          ? certain
            ? `Certain. This lane reads ${p0 > 0.5 ? '0' : '1'} on every single shot.`
            : 'Still an even split.'
          : step === 0
            ? 'Not started.'
            : `After ${step} of 3.`}
      </p>
    </div>
  )
}

export default function OrderMatters() {
  const [step, setStep] = useState(0)

  return (
    <div className="fig-om">
      <div className="fig-om-lanes">
        {LANES.map((lane) => (
          <Lane key={lane.id} lane={lane} step={step} />
        ))}
      </div>

      <div className="fig-om-controls">
        <button
          type="button"
          className="fig-om-step"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          Back
        </button>
        <span className="fig-om-counter">Gate {step} of 3</span>
        <button
          type="button"
          className="fig-om-step is-primary"
          onClick={() => setStep((s) => Math.min(3, s + 1))}
          disabled={step === 3}
        >
          Apply the next gate
        </button>
      </div>

      <p className={`fig-om-verdict${step === 3 ? ' is-done' : ''}`}>
        {step === 3
          ? 'One H, one Z, one H on the left. One Z, two H on the right. The same three gates, and the left lane never reads 0 while the right lane always does. H, then Z, then H is the X gate. Z, then H, then H is just Z.'
          : 'Two lanes, the same three gates, applied in a different order. Step them forward one gate at a time and notice where the two lanes stop agreeing.'}
      </p>
    </div>
  )
}
