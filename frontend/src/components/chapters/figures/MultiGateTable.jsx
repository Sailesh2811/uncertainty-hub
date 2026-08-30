import { useState } from 'react'
import { concurrence } from './twoQubitMath.js'
import { circuitOf, run, allStates } from './registerMath.js'

/**
 * Fig. — the multi qubit gates, each acting on the same starting state.
 *
 * A gate table is only useful if every row is doing the same experiment, so
 * each of these is applied to the same two qubit input and the four amplitudes
 * are shown before and after. The input is deliberately not a basis state: on
 * |00⟩ several of these gates do nothing at all, and a table of nothing
 * teaches nothing.
 *
 * The last column is the one to read first. Entangles or does not entangle is
 * the property this chapter has been building towards, and it does not line up
 * with how complicated the gate looks. SWAP touches both qubits, moves real
 * information between them, and never entangles anything.
 */

const N = 2

const ZOO = [
  {
    id: 'CX',
    title: 'CNOT',
    steps: [['CX', [1], [0]]],
    line: 'Flips q1 when q0 is 1. The standard way to entangle, and the standard way to un-entangle, since applying it twice does nothing.',
  },
  {
    id: 'CZ',
    title: 'CZ',
    steps: [['CZ', [1], [0]]],
    line: 'Puts a minus sign on |11⟩ and changes no probability on its own. It still entangles, because a sign on one amplitude is enough to stop the pair factoring. Symmetric in its two wires, which the usual drawing hides.',
  },
  {
    id: 'SWAP',
    title: 'SWAP',
    steps: [['SWAP', [0, 1]]],
    line: 'Exchanges the two qubits completely. It moves information without measuring it, and it never creates entanglement, whatever it is given.',
  },
  {
    id: 'CXback',
    title: 'CNOT, reversed',
    steps: [['CX', [0], [1]]],
    line: 'The same gate with the wires swapped, and a different operation. Compare it with the first row.',
  },
  {
    id: 'twoH',
    title: 'H on both wires',
    steps: [['H', 0], ['H', 1]],
    line: 'Two single qubit gates, listed here as the control case. It rewrites every amplitude and entangles nothing, because no single qubit gate ever can.',
  },
]

/* An input where every gate has something to do.
   q0 is |+> and q1 is a lopsided superposition. |00> alone would leave CZ and
   the reversed CNOT doing literally nothing, and |++> is an eigenstate of
   CNOT, so both of the obvious choices hide the very differences this table
   exists to show. The angle is small enough that CNOT entangles strongly and
   large enough that |11> keeps a real amplitude for CZ to act on. */
const PREP = [['H', 0], ['RY', [1], [], Math.PI / 5]]

export default function MultiGateTable() {
  const [pick, setPick] = useState('CX')
  const gate = ZOO.find((g) => g.id === pick)

  const before = run(circuitOf(N, PREP))
  const after = run(circuitOf(N, [...PREP, ...gate.steps]))
  const rows = allStates(before, N)
  const outs = allStates(after, N)

  // Two qubits, so the honest measure is chapter 5's concurrence rather than
  // part 07's per qubit reading, which is built for a whole register and reads
  // deceptively low on a partly entangled pair.
  const entBefore = concurrence(before.statevector)
  const entAfter = concurrence(after.statevector)
  const entangles = entAfter > entBefore + 1e-6

  return (
    <div className="fig6-panel fig-zoo6">
      <div className="fig6-chips" role="group" aria-label="Gate">
        {ZOO.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`fig6-chip${g.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      <table className="fig6-table fig-zoo6-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            <th scope="col">Before</th>
            <th scope="col">After</th>
            <th scope="col">Moved?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const moved = Math.abs(r.amp.re - outs[i].amp.re) > 0.005
              || Math.abs(r.amp.im - outs[i].amp.im) > 0.005
            return (
              <tr key={r.label} className={moved ? 'is-moved' : ''}>
                <th scope="row">|{r.label}⟩</th>
                <td>{r.amp.re.toFixed(3)}</td>
                <td className="is-key">{outs[i].amp.re.toFixed(3)}</td>
                <td>{moved ? 'yes' : 'no'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <dl className="fig6-readout">
        <div>
          <dt>Entanglement before</dt>
          <dd>{entBefore.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Entanglement after</dt>
          <dd className={entangles ? 'is-key' : ''}>{entAfter.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Does it entangle?</dt>
          <dd className={entangles ? 'is-key' : ''}>{entangles ? 'yes' : 'no'}</dd>
        </div>
      </dl>

      <p className="fig6-note">{gate.line}</p>

      <p className={`fig6-verdict${entangles ? ' is-on' : ''}`}>
        {entangles
          ? 'This one entangles, and it needed both wires to be in superposition to do it, which the input here supplies. Give it |00⟩ instead and it would leave the pair separable.'
          : 'This one does not entangle, however much it rearranges. SWAP is the surprising row: it is a genuine two qubit gate that moves information across the register and still leaves both qubits with states of their own.'}
      </p>
    </div>
  )
}
