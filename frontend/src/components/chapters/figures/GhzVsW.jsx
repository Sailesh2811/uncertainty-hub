import { useState } from 'react'
import { concurrence, KETS } from './twoQubitMath.js'
import { circuitOf, run, populated, collapseOn } from './registerMath.js'

/**
 * Fig. — two three qubit states, both entangled, that break in opposite ways.
 *
 * On two qubits, entanglement is one number and there is nothing else to say.
 * On three there is genuinely more than one kind, and this is the cleanest
 * demonstration of it available: two states with identical single qubit
 * statistics that respond completely differently to losing a qubit.
 *
 * Measure one qubit of a GHZ state and the other two are left in a product
 * state, every time. All the entanglement was between the three of them at
 * once, and removing one destroys it.
 *
 * Measure one qubit of a W state and two times in three the other two are left
 * in a Bell state. The entanglement is spread across the pairs, so losing a
 * qubit damages it rather than destroying it.
 *
 * This is why the beginner track's single number stops being enough, and it is
 * the reason error correction schemes care which shape of entanglement they
 * are building.
 */

const S3 = 1 / Math.sqrt(3)

/* GHZ comes from a circuit. W is written out: the standard preparation needs
   controlled rotations the chapter has not introduced, and the point here is
   what the state does, not how to build it. */
const GHZ_STEPS = [['H', 0], ['CX', [1], [0]], ['CX', [2], [0]]]
const W_STATE = {
  statevector: Array.from({ length: 8 }, (_, i) => ({ re: [1, 2, 4].includes(i) ? S3 : 0, im: 0 })),
}

const CASES = [
  {
    id: 'ghz',
    label: 'GHZ',
    formula: '(|000⟩ + |111⟩)/√2',
    result: () => run(circuitOf(3, GHZ_STEPS)),
    note: 'All three qubits share one correlation. It is the state a three qubit Bell test uses, and it is as fragile as it is strong.',
  },
  {
    id: 'w',
    label: 'W',
    formula: '(|001⟩ + |010⟩ + |100⟩)/√3',
    result: () => W_STATE,
    note: 'Exactly one qubit is 1, and which one is undecided. The entanglement is spread across the three pairs rather than shared by all three at once.',
  },
]

export default function GhzVsW() {
  const [pick, setPick] = useState('ghz')
  const [outcome, setOutcome] = useState(null)

  const kind = CASES.find((k) => k.id === pick)
  const result = kind.result()
  const states = populated(result, 3)

  const branch = outcome === null ? null : collapseOn(result, 3, 2, outcome)
  const left = branch ? concurrence(branch.state) : null

  const both = [0, 1].map((k) => {
    const b = collapseOn(result, 3, 2, k)
    return { k, p: b.p, conc: concurrence(b.state), state: b.state }
  })

  return (
    <div className="fig6-panel fig-ghz">
      <div className="fig6-chips" role="group" aria-label="State">
        {CASES.map((k) => (
          <button
            key={k.id}
            type="button"
            className={`fig6-chip${k.id === pick ? ' is-active' : ''}`}
            onClick={() => { setPick(k.id); setOutcome(null) }}
          >
            {k.label}
          </button>
        ))}
      </div>

      <p className="fig-ghz-formula">{kind.formula}</p>

      <div className="fig6-chips">
        {states.map((s) => (
          <span key={s.label} className="fig-ghz-term">
            |{s.label}⟩ <em>{s.prob.toFixed(2)}</em>
          </span>
        ))}
      </div>

      <p className="fig6-label">Now measure q2 and look at what is left of q0 and q1</p>

      <div className="fig-ghz-branches">
        {both.map((b) => (
          <button
            key={b.k}
            type="button"
            className={`fig-ghz-branch${outcome === b.k ? ' is-active' : ''}${b.conc > 0.5 ? ' is-alive' : ''}`}
            onClick={() => setOutcome(b.k)}
          >
            <span className="fig-ghz-branch-head">q2 reads {b.k}</span>
            <span className="fig-ghz-branch-p">{(b.p * 100).toFixed(0)}% of the time</span>
            <span className="fig-ghz-branch-left">
              {KETS.map((ket, i) => (Math.abs(b.state[i].re) > 0.005
                ? `${b.state[i].re.toFixed(2)} ${ket}`
                : null)).filter(Boolean).join('  +  ') || 'nothing'}
            </span>
            <span className="fig-ghz-branch-conc">
              entanglement left: <b>{b.conc.toFixed(2)}</b>
            </span>
          </button>
        ))}
      </div>

      <p className={`fig6-verdict${left > 0.5 ? ' is-on' : ''}`}>
        {outcome === null
          ? 'Press either outcome. The two states look equally entangled from the outside, so the interesting question is what survives.'
          : pick === 'ghz'
            ? 'Nothing survives. Whichever way the measurement goes, the remaining pair is a product state with no entanglement at all. A GHZ state holds all its correlation between the three qubits together, so losing one loses everything.'
            : left > 0.5
              ? 'A maximally entangled pair survives, and this happens two times in three. A W state keeps its entanglement in the pairs, so a lost qubit costs you a qubit rather than the whole state.'
              : 'This is the unlucky third. When the 1 turns out to have been on the qubit you measured, the other two are left at |00⟩ and there is nothing to share. The other outcome is the common one.'}
      </p>

      <p className="fig6-note">{kind.note}</p>
    </div>
  )
}
