import { useState } from 'react'
import { c } from './gateMath.js'
import { KETS, KET00, BELL, tensor, probs4, fmt4, concurrence } from './twoQubitMath.js'

/**
 * Fig. — two qubits are four amplitudes, not two states.
 *
 * Every chapter so far has described a qubit with two numbers, so the natural
 * guess about two qubits is that they take four numbers, two each. They take
 * four numbers that belong to the pair, which is a different thing and is the
 * fact the whole chapter rests on.
 *
 * The figure makes the difference visible by listing the four amplitudes for
 * states the reader can already name. Two of the offered states really are two
 * qubits side by side and the panel says which two single qubit states they
 * are. The Bell state is offered the same way and the panel has nothing to put
 * in those slots, because there is nothing to put there.
 *
 * The bit ordering is stated on screen rather than assumed. The left digit is
 * the first qubit here, which is the reading order the circuit diagrams use
 * and the opposite of Qiskit's convention.
 */

const R2 = Math.SQRT1_2
const K0 = [c(1), c(0)]
const K1 = [c(0), c(1)]
const KP = [c(R2), c(R2)]

const CHOICES = [
  {
    id: '|00⟩',
    psi: KET00,
    parts: ['|0⟩', '|0⟩'],
    line: 'Both qubits are definitely 0. One amplitude is 1 and the rest are 0.',
  },
  {
    id: '|01⟩',
    psi: tensor(K0, K1),
    parts: ['|0⟩', '|1⟩'],
    line: 'A is 0 and B is 1. Still two separate qubits, each with its own answer.',
  },
  {
    id: '|+0⟩',
    psi: tensor(KP, K0),
    parts: ['|+⟩', '|0⟩'],
    line: 'A is in superposition and B is not. Two amplitudes are non zero, and the pair still splits cleanly in two.',
  },
  {
    id: '|++⟩',
    psi: tensor(KP, KP),
    parts: ['|+⟩', '|+⟩'],
    line: 'Both qubits are random and all four amplitudes are equal. Random is not the same as entangled, which is the trap part 02 closes.',
  },
  {
    id: 'Φ+',
    psi: BELL['Φ+'],
    parts: null,
    line: 'Two amplitudes, and no way to split the pair. There are no two single qubit states whose product gives this, and part 02 proves it rather than asserting it.',
  },
]

export default function FourAmplitudes() {
  const [pick, setPick] = useState('|+0⟩')
  const choice = CHOICES.find((s) => s.id === pick)
  const p = probs4(choice.psi)
  const ent = concurrence(choice.psi) > 1e-9

  return (
    <div className="fig5-panel fig-four">
      <div className="fig5-chips" role="group" aria-label="State">
        {CHOICES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig5-chip${s.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(s.id)}
          >
            {s.id}
          </button>
        ))}
      </div>

      <table className="fig5-table">
        <thead>
          <tr>
            <th scope="col">Outcome</th>
            <th scope="col">A</th>
            <th scope="col">B</th>
            <th scope="col">Amplitude</th>
            <th scope="col">Probability</th>
          </tr>
        </thead>
        <tbody>
          {KETS.map((k, i) => (
            <tr key={k} className={p[i] > 1e-9 ? 'is-live' : 'is-dead'}>
              <th scope="row">{k}</th>
              <td>{k[1]}</td>
              <td>{k[2]}</td>
              <td>{fmt4(choice.psi[i])}</td>
              <td className="is-key">{p[i].toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="fig-four-split">
        <p className="fig5-label">Can it be split into two qubits?</p>
        {choice.parts ? (
          <p className="fig-four-parts">
            Yes: <b>{choice.parts[0]}</b> for A and <b>{choice.parts[1]}</b> for B
          </p>
        ) : (
          <p className="fig-four-parts is-no">No. There is no pair of single qubit states that multiply out to this.</p>
        )}
      </div>

      <p className={`fig5-verdict${ent ? ' is-on' : ''}`}>{choice.line}</p>

      <p className="fig5-note">
        Bit order: the left digit is qubit A, the right is qubit B, so |01⟩ means
        A is 0 and B is 1. Qiskit writes it the other way round.
      </p>
    </div>
  )
}
