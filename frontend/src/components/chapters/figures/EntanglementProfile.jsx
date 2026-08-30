import { useState } from 'react'
import { circuitOf, run, populated, entanglementProfile } from './registerMath.js'

/**
 * Fig. — which qubits are entangled with the rest, gate by gate.
 *
 * Chapter 5 had one number for one pair. On a register there is no single
 * number, and the useful reading is per qubit: how much of this qubit's
 * description belongs to the register rather than to itself.
 *
 * The measure is the one chapter 5 already earned. A qubit with a state of its
 * own has a Bloch vector of length 1, half of a Bell pair has none at all, so
 * one minus the length is a reading between 0 and 1. It is cheap, it needs
 * nothing the simulator does not already return, and it makes the chapter's
 * central claim visible: single qubit gates never move a bar, and two qubit
 * gates are the only things that do.
 *
 * The limitation is real and part 07 says so rather than hiding it. This
 * measures a qubit against the whole rest of the register and cannot say who
 * it is entangled with. Two separate Bell pairs and one four qubit state give
 * the same four bars.
 */

const N = 4

const RECIPES = [
  {
    id: 'idle',
    label: 'Nothing',
    steps: [],
    note: 'All four qubits are |0⟩, each with a perfectly good state of its own.',
  },
  {
    id: 'local',
    label: 'A gate on every wire',
    steps: [['H', 0], ['H', 1], ['T', 2], ['X', 3]],
    note: 'Four single qubit gates. Every bar is still flat, and no amount of single qubit work will ever change that.',
  },
  {
    id: 'pair',
    label: 'One Bell pair',
    steps: [['H', 0], ['CX', [1], [0]]],
    note: 'One two qubit gate lights exactly two bars. The other two qubits are untouched and still have states of their own.',
  },
  {
    id: 'two-pairs',
    label: 'Two Bell pairs',
    steps: [['H', 0], ['CX', [1], [0]], ['H', 2], ['CX', [3], [2]]],
    note: 'All four bars are full, and yet this is two separate pairs that could be carried to two different cities. The bars cannot tell you that, which is the limitation worth knowing.',
  },
  {
    id: 'ghz',
    label: 'All four together',
    steps: [['H', 0], ['CX', [1], [0]], ['CX', [2], [0]], ['CX', [3], [0]]],
    note: 'A four qubit GHZ state. Identical bars to the two pairs above, and a completely different object.',
  },
]

export default function EntanglementProfile() {
  const [pick, setPick] = useState('pair')
  const [step, setStep] = useState(99)

  const recipe = RECIPES.find((r) => r.id === pick)
  const upto = Math.min(step, recipe.steps.length)
  const result = run(circuitOf(N, recipe.steps.slice(0, upto)))
  const profile = entanglementProfile(result, N)
  const states = populated(result, N)

  return (
    <div className="fig6-panel fig-prof">
      <div className="fig6-chips" role="group" aria-label="Circuit">
        {RECIPES.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`fig6-chip${r.id === pick ? ' is-active' : ''}`}
            onClick={() => { setPick(r.id); setStep(99) }}
          >
            {r.label}
          </button>
        ))}
      </div>

      <ol className="fig6-track">
        <li className="fig6-node is-start">|0000⟩</li>
        {recipe.steps.length === 0 && <li className="fig6-node is-none">no gates</li>}
        {recipe.steps.map(([type, targets, controls], i) => (
          <li
            key={i}
            className={`fig6-node${i < upto ? ' is-done' : ''}${controls?.length ? ' is-two' : ''}`}
          >
            {type} q{Array.isArray(targets) ? targets[0] : targets}
            {controls?.length ? ` from q${controls[0]}` : ''}
          </li>
        ))}
      </ol>

      <div className="fig-prof-bars">
        {profile.map((v, q) => (
          <div className="fig-prof-row" key={q}>
            <span className="fig-prof-name">q{q}</span>
            <span className="fig-prof-track">
              <span className="fig-prof-fill" style={{ width: `${v * 100}%` }} />
            </span>
            <span className="fig-prof-val">{v.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <p className="fig6-label">How much of each qubit belongs to the register rather than to itself</p>

      <p className="fig-prof-state">
        {states.length} of {2 ** N} basis states populated
        {states.length <= 4 ? `: ${states.map((s) => `|${s.label}⟩`).join(', ')}` : ''}
      </p>

      <div className="fig6-chips">
        <button
          type="button"
          className="fig6-btn"
          onClick={() => setStep(Math.max(0, upto - 1))}
          disabled={upto === 0}
        >
          Back
        </button>
        <span className="fig6-counter">Gate {upto} of {recipe.steps.length}</span>
        <button
          type="button"
          className="fig6-btn is-primary"
          onClick={() => setStep(upto + 1)}
          disabled={upto === recipe.steps.length}
        >
          Next gate
        </button>
      </div>

      <p className="fig6-verdict is-on">{recipe.note}</p>
    </div>
  )
}
