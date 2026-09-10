import { useState } from 'react'
import { circuitOf, run, labelOf } from './registerMath.js'
import { oracleById } from './deutsch.js'

/**
 * Fig. — the circuit, stepped through, with the register described at each cut.
 *
 * The algorithm is five stages long and the reader has now met four of them
 * separately. What they have not seen is the order, and order is the only
 * thing left that can go wrong in their head: the closing Hadamards are the
 * same gates as the opening ones, and a reader who has not watched them arrive
 * in sequence tends to remember one set of Hadamards rather than two.
 *
 * So the figure is a stepper rather than a static diagram. Each stage names
 * the gates and then says, in words, what the register now holds, because
 * "an equal sum over every input, with a sign on each" is the description a
 * reader needs and a list of amplitudes is not.
 *
 * The count of terms carrying amplitude is printed at every stage from the
 * engine. It goes 1, then 2^n, then 2^n, then 1, and that shape is the
 * algorithm: spread out, mark, collapse back. Every later algorithm in the
 * course has the same shape, which is why it is worth naming here.
 */

const STAGES = [
  {
    label: 'Start',
    gates: 'All wires at |0⟩',
    says: 'Nothing has happened. The input register holds the single state all zeros, and the target holds |0⟩.',
  },
  {
    label: 'Prepare the target',
    gates: 'X then H on the target wire',
    says: 'The target is now |−⟩. This is the wire the oracle will write to, and it has been set up so that writing to it does nothing to it.',
  },
  {
    label: 'Spread the inputs',
    gates: 'H on every input wire',
    says: 'The input register is an equal sum over all 2^n inputs. Every input is present, and all of them carry the same amplitude.',
  },
  {
    label: 'Query',
    gates: 'The oracle, once',
    says: 'Each term picked up a sign given by f of its own input. The heights have not changed at all, so a measurement here would still return a uniformly random input.',
  },
  {
    label: 'Interfere and read',
    gates: 'H on every input wire again',
    says: 'The signs have turned into heights. All the amplitude is on all zeros if f was constant, and none of it is there if f was balanced.',
  },
]

export default function DJCircuit() {
  const [stage, setStage] = useState(4)
  const [pick, setPick] = useState('balanced_first')

  const n = 2
  const oracle = oracleById(pick)

  // Built up stage by stage rather than sliced out of the full list. The two
  // sets of input Hadamards are identical, so an index into a flat list is one
  // off-by-one away from showing the wrong half of the algorithm.
  const inputH = Array.from({ length: n }, (_, q) => ['H', q])
  const prep = [['X', n], ['H', n]]
  const STEPS_AT = [
    [],
    prep,
    [...prep, ...inputH],
    [...prep, ...inputH, ...oracle.steps(n)],
    [...prep, ...inputH, ...oracle.steps(n), ...inputH],
  ]

  const result = run(circuitOf(n + 1, STEPS_AT[stage]))
  const live = result.statevector.filter((a) => a.re * a.re + a.im * a.im > 1e-9).length
  const size = 2 ** n

  // The input register marginal, for the little strip under the diagram.
  const marginal = Array.from({ length: size }, (_, y) => {
    let total = 0
    for (const bit of [0, 1]) {
      const amp = result.statevector[y + bit * size]
      total += amp.re * amp.re + amp.im * amp.im
    }
    return total
  })

  const current = STAGES[stage]

  return (
    <div className="fig9-panel fig-dj-circuit">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {['constant_0', 'balanced_first'].map((id) => (
          <button
            key={id}
            type="button"
            className={`fig9-chip${id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(id)}
          >
            {oracleById(id).label}
          </button>
        ))}
      </div>

      <ol className="fig9-track fig-dj-stages">
        {STAGES.map((s, i) => (
          <li key={s.label}>
            <button
              type="button"
              className={`fig9-node${i === stage ? ' is-gate' : ''}${i < stage ? ' is-done' : ''}`}
              onClick={() => setStage(i)}
            >
              {s.label}
            </button>
          </li>
        ))}
      </ol>

      <div className="fig-dj-wires">
        <div className="fig-dj-wire">
          <span className="fig-dj-wire-name">q0</span>
          <span className={`fig-dj-cell${stage >= 2 ? ' is-on' : ''}`}>H</span>
          <span className={`fig-dj-cell is-oracle${stage >= 3 ? ' is-on' : ''}`}>f</span>
          <span className={`fig-dj-cell${stage >= 4 ? ' is-on' : ''}`}>H</span>
          <span className={`fig-dj-cell is-meter${stage >= 4 ? ' is-on' : ''}`}>read</span>
        </div>
        <div className="fig-dj-wire">
          <span className="fig-dj-wire-name">q1</span>
          <span className={`fig-dj-cell${stage >= 2 ? ' is-on' : ''}`}>H</span>
          <span className={`fig-dj-cell is-oracle${stage >= 3 ? ' is-on' : ''}`}>f</span>
          <span className={`fig-dj-cell${stage >= 4 ? ' is-on' : ''}`}>H</span>
          <span className={`fig-dj-cell is-meter${stage >= 4 ? ' is-on' : ''}`}>read</span>
        </div>
        <div className="fig-dj-wire is-target">
          <span className="fig-dj-wire-name">q2</span>
          <span className={`fig-dj-cell${stage >= 1 ? ' is-on' : ''}`}>X H</span>
          <span className={`fig-dj-cell is-oracle${stage >= 3 ? ' is-on' : ''}`}>f</span>
          <span className="fig-dj-cell is-empty" />
          <span className="fig-dj-cell is-empty" />
        </div>
      </div>
      <p className="fig9-label">
        Two input wires and one target. The oracle is one gate spanning all
        three, and it is used once.
      </p>

      <div className="fig-dj-prob" role="img" aria-label="Probability of each input register outcome">
        {marginal.map((p, y) => (
          <div className={`fig-dj-prob-col${y === 0 ? ' is-zero' : ''}`} key={y}>
            <div className="fig-dj-prob-track">
              <span className="fig-dj-prob-fill" style={{ height: `${p * 100}%` }} />
            </div>
            <span className="fig-dj-prob-tick">{labelOf(y, n)}</span>
          </div>
        ))}
      </div>

      <dl className="fig9-readout">
        <div>
          <dt>Stage</dt>
          <dd className="is-key">{current.label}</dd>
        </div>
        <div>
          <dt>Gates applied</dt>
          <dd>{current.gates}</dd>
        </div>
        <div>
          <dt>Terms carrying amplitude</dt>
          <dd className="is-key">{live}</dd>
        </div>
      </dl>

      <p className="fig9-verdict is-on">{current.says}</p>

      <p className="fig9-note">
        Watch the term count: one, then many, then many, then one. Spread out,
        mark, collapse back. Grover and phase estimation both have this shape,
        and this is the smallest place in the course to meet it.
      </p>
    </div>
  )
}
