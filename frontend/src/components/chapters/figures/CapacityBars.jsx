import { useState } from 'react'

/**
 * Fig. — how many classical bits one qubit can carry, in three situations.
 *
 * The protocol reads like a loophole, so the honest thing is to show where the
 * ceiling actually is. There is one, it is a theorem, and superdense coding
 * sits exactly on it rather than sneaking past it.
 *
 * Without shared entanglement, one qubit carries one classical bit. That is
 * Holevo's bound, and part 05's control experiment is a demonstration of it:
 * with no pair, the X gate arrives and the Z gate does not.
 *
 * With shared entanglement it carries two, and that is also a ceiling. There
 * is no three bit version and no protocol waiting to be discovered, which is
 * the part a reader most wants to be untrue.
 */

const CASES = [
  {
    id: 'plain',
    label: 'One qubit, nothing shared',
    bits: 1,
    note: 'A qubit has two amplitudes and a continuum of possible states, which suggests it should carry a lot. It carries one bit. Holevo\'s bound says the extra description is not readable, because a measurement returns one outcome and there is a hard limit on what a distribution over outcomes can tell you.',
  },
  {
    id: 'dense',
    label: 'One qubit, with a shared pair',
    bits: 2,
    note: 'Superdense coding, and it sits exactly on the ceiling rather than under it. The shared pair is what buys the second bit, and it buys precisely one extra bit and no more.',
  },
  {
    id: 'dream',
    label: 'One qubit, three bits',
    bits: 3,
    impossible: true,
    note: 'Not possible, with any amount of shared entanglement and any protocol. Two is the limit, so superdense coding is not a first step towards unlimited compression: it is the whole of what the trick can do.',
  },
]

const MAX = 3

export default function CapacityBars() {
  const [pick, setPick] = useState('dense')
  const current = CASES.find((c) => c.id === pick)

  return (
    <div className="fig6-panel fig-cap">
      <div className="fig6-chips" role="group" aria-label="Situation">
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

      <div className="fig-cap-bars">
        {CASES.map((c) => (
          <div className={`fig-cap-row${c.id === pick ? ' is-current' : ''}`} key={c.id}>
            <span className="fig-cap-name">{c.label}</span>
            <span className="fig-cap-track">
              <span
                className={`fig-cap-fill${c.impossible ? ' is-impossible' : ''}`}
                style={{ width: `${(c.bits / MAX) * 100}%` }}
              />
              <span className="fig-cap-ceiling" style={{ left: `${(2 / MAX) * 100}%` }} />
            </span>
            <span className={`fig-cap-val${c.impossible ? ' is-impossible' : ''}`}>
              {c.impossible ? 'never' : `${c.bits} bit${c.bits > 1 ? 's' : ''}`}
            </span>
          </div>
        ))}
      </div>
      <p className="fig6-label">The dashed line is the ceiling, and it does not move</p>

      <p className="fig6-note">{current.note}</p>

      <p className={`fig6-verdict${pick === 'dream' ? '' : ' is-on'}`}>
        {pick === 'dream'
          ? 'The bar is drawn past the line so it is clear what is being ruled out. Nothing reaches there. Entanglement doubles the capacity of a qubit and then stops.'
          : 'Superdense coding does not beat the bound, it saturates it. That is a stronger statement than beating one: it means the protocol is optimal and there is nothing better left to look for.'}
      </p>
    </div>
  )
}
