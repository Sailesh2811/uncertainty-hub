import { useState } from 'react'
import { circuitOf, run, allStates, labelOf, labelPos } from './registerMath.js'

/**
 * Fig. — a one qubit gate on a big register, and what it actually touches.
 *
 * The honest description of a gate on wire k of an n qubit register is a 2^n
 * by 2^n matrix, and a reader who takes that literally concludes that adding a
 * qubit makes every gate exponentially more expensive. It does not, and the
 * reason is worth a part of its own.
 *
 * A one qubit gate never mixes amplitudes whose other bits differ. It sorts
 * the 2^n amplitudes into 2^(n-1) pairs that differ only in bit k, and applies
 * the same tiny 2 by 2 matrix to each pair. So the work is linear in the
 * number of amplitudes, not quadratic, and the huge matrix is a description
 * nobody ever builds.
 *
 * The figure draws the pairing. Choose a wire and the amplitudes that share a
 * pair get joined, and the reader can see that the pairs are exactly the ones
 * whose labels differ in that one position.
 */

const N = 3
const SIZE = 2 ** N

const GATES = [
  { id: 'H', label: 'H' },
  { id: 'X', label: 'X' },
  { id: 'Z', label: 'Z' },
]

export default function GateOnWire() {
  const [wire, setWire] = useState(1)
  const [gate, setGate] = useState('H')
  const [applied, setApplied] = useState(false)

  // Start from a state where every amplitude is different, so a reader can
  // see which ones moved. Two H gates and a T make all eight populated and
  // unequal, which |000> or |+++> would not.
  const prep = [['H', 0], ['H', 1], ['H', 2], ['T', 1], ['T', 2]]
  const steps = applied ? [...prep, [gate, wire]] : prep
  const result = run(circuitOf(N, steps))
  const states = allStates(result, N)

  // Little-endian: the pair for a gate on wire k differs in bit k.
  const partnerOf = (i) => i ^ (1 << wire)

  return (
    <div className="fig6-panel fig-wire">
      <div className="fig-wire-picks">
        <div>
          <p className="fig6-label">Apply to wire</p>
          <div className="fig6-chips">
            {Array.from({ length: N }, (_, q) => (
              <button
                key={q}
                type="button"
                className={`fig6-chip${q === wire ? ' is-active' : ''}`}
                onClick={() => { setWire(q); setApplied(false) }}
              >
                q{q}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="fig6-label">Which gate</p>
          <div className="fig6-chips">
            {GATES.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`fig6-chip${g.id === gate ? ' is-active' : ''}`}
                onClick={() => { setGate(g.id); setApplied(false) }}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <table className="fig6-table fig-wire-table">
        <thead>
          <tr>
            <th scope="col">Address</th>
            <th scope="col">State</th>
            <th scope="col">Pairs with</th>
            <th scope="col">Amplitude</th>
          </tr>
        </thead>
        <tbody>
          {states.map((s) => {
            const partner = partnerOf(s.index)
            // No visual grouping of the pairs: partners are only ever adjacent
            // rows when the gate is on the last wire, so drawing blocks would
            // assert the wrong pairing for every other choice. The "Pairs with"
            // column says it exactly instead.
            return (
              <tr key={s.index}>
                <th scope="row">{s.index}</th>
                <td>
                  {s.label.split('').map((bit, q) => (
                    <span key={q} className={q === labelPos(wire, N) ? 'fig-wire-hot' : ''}>{bit}</span>
                  ))}
                </td>
                <td className="is-key">{labelOf(partner, N)}</td>
                <td>{s.amp.re.toFixed(3)}{Math.abs(s.amp.im) > 0.0005 ? ` ${s.amp.im < 0 ? '−' : '+'} ${Math.abs(s.amp.im).toFixed(3)}i` : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="fig6-chips">
        <button
          type="button"
          className={`fig6-btn${applied ? '' : ' is-primary'}`}
          onClick={() => setApplied((v) => !v)}
        >
          {applied ? 'Undo the gate' : `Apply ${gate} to q${wire}`}
        </button>
      </div>

      <dl className="fig6-readout">
        <div>
          <dt>The matrix, if you wrote it out</dt>
          <dd>{SIZE} by {SIZE}, so {(SIZE * SIZE).toLocaleString()} numbers</dd>
        </div>
        <div>
          <dt>What the simulator does instead</dt>
          <dd className="is-key">{SIZE / 2} pairs, one 2 by 2 each</dd>
        </div>
      </dl>

      <p className="fig6-verdict is-on">
        Every row is paired with the one whose label differs only at q{wire}. The
        gate acts inside those pairs and never across them, so the cost is one
        sweep of the amplitudes rather than anything squared. That is why a one
        qubit gate on fifty qubits is still a one qubit gate.
      </p>
    </div>
  )
}
