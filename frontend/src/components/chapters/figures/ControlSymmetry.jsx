import { useState } from 'react'
import { circuitOf, run, populated } from './registerMath.js'

/**
 * Fig. — swap the control and the target, and see which gates notice.
 *
 * "Control" and "target" sound like roles the hardware enforces, and for CNOT
 * they behave like it: swapping them gives a different circuit. For CZ they do
 * not. CZ applied from q0 to q1 and from q1 to q0 are the same operation, down
 * to the last amplitude, and the usual drawing with a dot on one wire and a Z
 * box on the other actively hides that.
 *
 * The reason is one line and the figure states it: CZ only ever multiplies the
 * |11⟩ amplitude by −1, and "both qubits are 1" is a symmetric condition.
 * Nothing in it distinguishes the two wires.
 *
 * This is worth a part because it is where a reader stops treating a control
 * as a physical thing and starts reading a controlled gate as what it is: a
 * rule about which amplitudes get touched.
 */

const CASES = [
  {
    id: 'CX',
    label: 'CNOT',
    note: 'Flips the target when the control is 1. "The control is 1" names one wire, so the two directions are different gates.',
  },
  {
    id: 'CZ',
    label: 'CZ',
    note: 'Puts a minus sign on |11⟩ and does nothing else. "Both are 1" names no wire in particular, so there is nothing for the two directions to disagree about.',
  },
]

/**
 * The input both lanes start from.
 *
 * Not |++>, which was the first choice and was badly wrong: |++> is an
 * eigenstate of CNOT, so both directions return it unchanged and the figure
 * cheerfully reported that CNOT is symmetric, which is the opposite of what
 * the part is about. An uneven superposition on the second wire has no such
 * symmetry to hide behind, and it still populates all four amplitudes so CZ
 * has something to put its minus sign on.
 */
const PREP = [['H', 0], ['RY', [1], [], Math.PI / 3]]

function runLane(type, control, target) {
  const result = run(circuitOf(2, [...PREP, [type, [target], [control]]]))
  return {
    result,
    states: populated(result, 2),
  }
}

export default function ControlSymmetry() {
  const [pick, setPick] = useState('CX')
  const kind = CASES.find((c) => c.id === pick)

  const forward = runLane(pick, 0, 1)
  const backward = runLane(pick, 1, 0)

  const same = forward.result.statevector.every((z, i) => {
    const w = backward.result.statevector[i]
    return Math.abs(z.re - w.re) < 1e-9 && Math.abs(z.im - w.im) < 1e-9
  })

  const render = (lane, title) => (
    <div className={`fig-sym-lane${same ? ' is-same' : ''}`}>
      <p className="fig6-label">{title}</p>
      <ol className="fig6-track">
        <li className="fig6-node is-start">|00⟩</li>
        <li className="fig6-node">prepare</li>
        <li className="fig6-node is-gate">{title.replace('Then ', '')}</li>
      </ol>
      <table className="fig6-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            <th scope="col">Amplitude</th>
          </tr>
        </thead>
        <tbody>
          {lane.states.map((s) => (
            <tr key={s.label}>
              <th scope="row">|{s.label}⟩</th>
              <td className={s.amp.re < -0.001 ? 'is-neg' : 'is-key'}>{s.amp.re.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <div className="fig6-panel fig-sym">
      <div className="fig6-chips" role="group" aria-label="Gate">
        {CASES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig6-chip${c.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="fig-sym-lanes">
        {render(forward, `${kind.label} from q0 to q1`)}
        {render(backward, `${kind.label} from q1 to q0`)}
      </div>

      <p className={`fig6-flag${same ? ' is-on' : ' is-off'}`}>
        {same
          ? 'The two lanes are identical, amplitude for amplitude.'
          : 'The two lanes disagree, so these are genuinely different gates.'}
      </p>

      <p className="fig6-note">{kind.note}</p>

      <p className={`fig6-verdict${same ? ' is-on' : ''}`}>
        {same
          ? 'CZ has no control. The diagram draws a dot on one wire and a Z on the other, which is a convention rather than a fact about the gate, and you may draw it either way round.'
          : 'CNOT does have a control. The two lanes disagree on two of the four amplitudes, so the dot and the shape on the diagram are naming different wires and cannot be exchanged.'}
      </p>
    </div>
  )
}
