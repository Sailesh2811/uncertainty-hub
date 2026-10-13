import { useState } from 'react'
import { GATES } from './gateMath.js'
import {
  KETS, KET00, applyOn, cnotAB, probs4, fmt4, concurrence, name4,
} from './twoQubitMath.js'

/**
 * Fig. — the same CNOT, on two different inputs, doing two different jobs.
 *
 * CNOT is usually introduced by its truth table, which makes it look like a
 * classical gate that happens to live on a quantum computer. On basis states
 * that is exactly what it is, and a reader who stops there will not see where
 * entanglement could possibly come from.
 *
 * So the figure runs it twice. On |00⟩ the CNOT does nothing at all and the
 * pair stays separable. Put one H in front, so the control is in superposition
 * rather than being 0 or 1, and the same gate produces a Bell state. Nothing
 * about the gate changed. What changed is that it was asked to act on a sum,
 * and by linearity it acted on both terms at once.
 *
 * The entanglement meter runs underneath both lanes. It is the number from the
 * previous figure, and watching it jump from 0 to 1 on the second lane and
 * stay at 0 on the first is the whole argument.
 */

const LANES = [
  {
    id: 'plain',
    title: 'Nothing, then CNOT on |00⟩',
    steps: ['I', 'CNOT'],
    note: 'I means "do nothing"; it keeps both lanes two steps long. The control is 0, so the target is left alone. This is the classical case and it entangles nothing.',
  },
  {
    id: 'super',
    title: 'H on A, then CNOT',
    steps: ['H', 'CNOT'],
    note: 'The control is now half 0 and half 1. The CNOT flips B in one half and not the other, and there is no way to describe that half by half.',
  },
]

/* Both lanes are two gates long so that the only difference between them is
   the first one. A one gate lane beside a two gate lane would leave a reader
   wondering whether the extra step, rather than the H, did the work. */
function run(steps, upto) {
  let psi = KET00
  for (let i = 0; i < upto; i += 1) {
    if (steps[i] === 'H') psi = applyOn(GATES.H, 'A', psi)
    else if (steps[i] === 'CNOT') psi = cnotAB(psi)
    // 'I' is the identity and is drawn only so the two lanes line up.
  }
  return psi
}

function Lane({ lane, step }) {
  const psi = run(lane.steps, Math.min(step, lane.steps.length))
  const p = probs4(psi)
  const cn = concurrence(psi)
  const label = name4(psi)

  return (
    <div className={`fig-cn-lane${cn > 0.5 ? ' is-entangled' : ''}`}>
      <p className="fig5-label">{lane.title}</p>

      <ol className="fig5-track">
        <li className="fig5-node is-start">|00⟩</li>
        {lane.steps.map((g, i) => (
          <li key={g + i} className={`fig5-node${i < step ? ' is-done' : ''}`}>{g}</li>
        ))}
      </ol>

      <div className="fig5-amps">
        {KETS.map((k, i) => (
          <div className="fig5-amp" key={k}>
            <span className="fig5-amp-ket">{k}</span>
            <span className="fig5-amp-bar">
              <span className="fig5-amp-fill" style={{ height: `${p[i] * 100}%` }} />
            </span>
            <span className="fig5-amp-val">{fmt4(psi[i])}</span>
          </div>
        ))}
      </div>

      <p className="fig-cn-state">{label ?? 'a two qubit state'}</p>

      <div className="fig5-meter">
        <span className="fig5-meter-label">Entangled</span>
        <span className="fig5-meter-track">
          <span className="fig5-meter-fill" style={{ width: `${cn * 100}%` }} />
        </span>
        <span className="fig5-meter-val">{cn.toFixed(2)}</span>
      </div>

      <p className="fig5-note">{lane.note}</p>
    </div>
  )
}

export default function CnotEntangler() {
  const [step, setStep] = useState(0)

  return (
    <div className="fig5-panel fig-cn">
      <table className="fig5-table fig-cn-truth">
        <thead>
          <tr>
            <th scope="col">In</th>
            <th scope="col">Out</th>
            <th scope="col">In</th>
            <th scope="col">Out</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">|00⟩</th><td>|00⟩</td>
            <th scope="row">|10⟩</th><td className="is-key">|11⟩</td>
          </tr>
          <tr>
            <th scope="row">|01⟩</th><td>|01⟩</td>
            <th scope="row">|11⟩</th><td className="is-key">|10⟩</td>
          </tr>
        </tbody>
      </table>
      <p className="fig5-note">
        CNOT flips B whenever A is 1, and leaves everything alone when A is 0.
        Read as a table it is entirely classical.
      </p>

      <div className="fig-cn-lanes">
        {LANES.map((lane) => <Lane key={lane.id} lane={lane} step={step} />)}
      </div>

      <div className="fig5-chips">
        <button
          type="button"
          className="fig5-btn"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          Back
        </button>
        <span className="fig5-counter">Step {step} of 2</span>
        <button
          type="button"
          className="fig5-btn is-primary"
          onClick={() => setStep((s) => Math.min(2, s + 1))}
          disabled={step === 2}
        >
          Apply the next gate
        </button>
      </div>

      <p className={`fig5-verdict${step === 2 ? ' is-on' : ''}`}>
        {step === 2
          ? 'Same gate, same starting state, and one H of difference. The left lane is still two separate qubits and the right lane cannot be separated at all.'
          : 'Step both lanes forward together and watch the meter under each one.'}
      </p>
    </div>
  )
}
