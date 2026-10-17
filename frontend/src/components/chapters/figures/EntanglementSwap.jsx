import { useState } from 'react'
import { circuitOf, run, collapseOn, entanglementProfile } from './registerMath.js'
import { concurrence } from './twoQubitMath.js'

/**
 * Fig. — teleporting half of an entangled pair, which links two strangers.
 *
 * Everything so far teleported a state Alice could have written down. The
 * protocol never needed that: it works on any state, including one that has no
 * description of its own because it is half of something else.
 *
 * Feed it half of a second entangled pair and something genuinely new happens.
 * The two outer qubits end up entangled with each other, at full strength, and
 * they have never interacted, never been in the same place, and were not
 * entangled a moment earlier. This is entanglement swapping.
 *
 * It matters because it is the only known way to build long distance
 * entanglement. Photons are lost exponentially with fibre length, so a direct
 * pair over a thousand kilometres is hopeless. Chaining short pairs and
 * swapping between them is what a quantum repeater does, and this figure is
 * the whole idea in four qubits.
 */

const N = 4

/* Two independent pairs: q0 with q1, and q2 with q3. Then a Bell measurement
   on the inner two, which is exactly Alice's step from the main protocol. */
const MAKE_PAIRS = [['H', 0], ['CX', [1], [0]], ['H', 2], ['CX', [3], [2]]]
const SWAP_MEAS = [['CX', [2], [1]], ['H', 1]]

const STAGES = [
  { label: 'Two separate pairs', steps: MAKE_PAIRS },
  { label: 'Measure the inner two', steps: [...MAKE_PAIRS, ...SWAP_MEAS] },
]

export default function EntanglementSwap() {
  const [stage, setStage] = useState(0)
  const [outcome, setOutcome] = useState(null)

  const result = run(circuitOf(N, STAGES[Math.min(stage, 1)].steps))
  const profile = entanglementProfile(result, N)

  // Collapse the inner wires onto a chosen pair of outcomes and read what is
  // left of the outer two.
  const branches = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => {
    const first = collapseOn(result, N, 1, a)
    const second = collapseOn({ statevector: first.state }, N - 1, 1, b)
    return { a, b, p: first.p * second.p, conc: concurrence(second.state) }
  })

  const chosen = outcome ? branches.find((br) => `${br.a}${br.b}` === outcome) : null

  return (
    <div className="fig8-panel fig-swap">
      <div className="fig8-chips" role="group" aria-label="Stage">
        {STAGES.map((s, i) => (
          <button
            key={s.label}
            type="button"
            className={`fig8-chip${i === stage ? ' is-active' : ''}`}
            onClick={() => { setStage(i); setOutcome(null) }}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <div className="fig-swap-map">
        {[0, 1, 2, 3].map((q) => (
          <div className={`fig-swap-node${profile[q] > 0.5 ? ' is-linked' : ''}`} key={q}>
            <span className="fig-swap-name">q{q}</span>
            <span className="fig-swap-who">{q === 0 ? 'Alice' : q === 3 ? 'Charlie' : 'the middle'}</span>
          </div>
        ))}
        <div className={`fig-swap-arc is-left${stage === 0 ? ' is-on' : ''}`} />
        <div className={`fig-swap-arc is-right${stage === 0 ? ' is-on' : ''}`} />
        <div className={`fig-swap-arc is-outer${stage >= 1 && chosen ? ' is-on' : ''}`} />
      </div>
      <p className="fig8-label">
        {stage === 0
          ? 'Two pairs, made independently. q0 and q3 have never met.'
          : chosen
            ? 'After the measurement, the outer two are a pair.'
            : 'The inner two have been measured together. Pick an outcome below.'}
      </p>

      {stage >= 1 && (
        <table className="fig8-table fig-swap-table">
          <thead>
            <tr>
              <th scope="col">The middle reads</th>
              <th scope="col">Chance</th>
              <th scope="col">Entanglement left between q0 and q3</th>
            </tr>
          </thead>
          <tbody>
            {branches.map((br) => (
              <tr
                key={`${br.a}${br.b}`}
                className={outcome === `${br.a}${br.b}` ? 'is-current' : ''}
              >
                <th scope="row">
                  <button type="button" className="chapter-row-pick" aria-pressed={outcome === `${br.a}${br.b}`} onClick={() => setOutcome(`${br.a}${br.b}`)}>{br.a}{br.b}</button>
                </th>
                <td>{br.p.toFixed(2)}</td>
                <td className="is-key">{br.conc.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className={`fig8-verdict${stage >= 1 ? ' is-on' : ''}`}>
        {stage === 0
          ? 'Two ordinary pairs, side by side. q0 is entangled with q1 and q2 with q3, and the outer two have nothing to do with each other.'
          : 'Every outcome leaves the outer two maximally entangled, and there is no outcome that fails. q0 and q3 have never interacted and were never in the same place, and they are now a Bell pair. That is how a repeater builds a long link out of short ones.'}
      </p>

      <p className="fig8-note">
        The measurement in the middle is the same Bell measurement Alice makes
        in the main protocol. Swapping is not a different trick, it is
        teleportation applied to a qubit that had no state of its own.
      </p>
    </div>
  )
}
