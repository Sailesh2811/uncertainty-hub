import { useState } from 'react'
import { circuitOf, run, allStates, bitOf } from './registerMath.js'

/**
 * Fig. — phase kickback, on the real engine, one input at a time.
 *
 * This is the mechanism the whole algorithm turns on, so it is shown on the
 * smallest case where it is visible: one input wire, one target wire, and no
 * superposition over inputs at all. Superposition arrives in the next part.
 * Mixing the two is what makes kickback feel like magic, because the reader
 * then has to watch four things move and cannot tell which one caused which.
 *
 * The claim being demonstrated has two halves and both need to be on screen.
 * The target does not change: it goes in as |−⟩ and comes out as |−⟩, so
 * nothing was written to it in any readable sense. And the input, which the
 * oracle never touched, comes out with a minus sign exactly when f(x) is 1.
 *
 * The target's Bloch vector is printed rather than drawn because the only
 * question about it is whether it moved, and a number answers that better than
 * a sphere. It reads x = -1 in every case here, which is |−⟩ exactly.
 *
 * Numbers come from lib/quantum/simulator.js through registerMath, so the
 * reader can rebuild this in the sandbox: X and H on q1, the input prep on q0,
 * then the oracle gate.
 */

const INPUTS = [
  { id: 'zero', label: 'x = 0', prep: [], reads: [0] },
  { id: 'one', label: 'x = 1', prep: [['X', 0]], reads: [1] },
]

const ORACLES = [
  { id: 'c0', label: 'f(x) = 0', gates: [], fx: () => 0 },
  { id: 'c1', label: 'f(x) = 1', gates: [['X', 1]], fx: () => 1 },
  { id: 'id', label: 'f(x) = x', gates: [['CX', [1], [0]]], fx: (x) => x },
]

export default function PhaseKickback() {
  const [inputId, setInputId] = useState('one')
  const [oracleId, setOracleId] = useState('id')

  const input = INPUTS.find((i) => i.id === inputId) ?? INPUTS[0]
  const oracle = ORACLES.find((o) => o.id === oracleId) ?? ORACLES[0]
  const x = input.reads[0]
  const fx = oracle.fx(x)

  // Target in |−⟩, input prepared, then the oracle. Nothing else.
  const before = run(circuitOf(2, [['X', 1], ['H', 1], ...input.prep]))
  const after = run(circuitOf(2, [['X', 1], ['H', 1], ...input.prep, ...oracle.gates]))

  const rows = allStates(after, 2).filter((s) => s.prob > 1e-9)
  const target = after.reducedStates[1]
  const targetBefore = before.reducedStates[1]

  const fmt = (v) => (Math.abs(v) < 1e-9 ? '0' : v.toFixed(3))
  const sign = (amp) => (amp.re < -1e-9 ? -1 : 1)
  const overall = rows.length ? sign(rows[0].amp) : 1

  return (
    <div className="fig9-panel fig-dj-kick">
      <div className="fig9-chips" role="group" aria-label="Input value">
        {INPUTS.map((i) => (
          <button
            key={i.id}
            type="button"
            className={`fig9-chip${i.id === input.id ? ' is-active' : ''}`}
            onClick={() => setInputId(i.id)}
          >
            {i.label}
          </button>
        ))}
      </div>

      <div className="fig9-chips" role="group" aria-label="Oracle">
        {ORACLES.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}`}
            onClick={() => setOracleId(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <p className="fig9-label">
        q1 is prepared in |−⟩ and left alone. q0 holds the input. The register
        is written q1 then q0, so q0 is the right hand character.
      </p>

      <table className="fig9-table fig-dj-kick-table">
        <thead>
          <tr><th>state</th><th>q0 (input)</th><th>q1 (target)</th><th>amplitude</th></tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.index}>
              <td>|{s.label}⟩</td>
              <td>{bitOf(s.index, 0)}</td>
              <td>{bitOf(s.index, 1)}</td>
              <td className={s.amp.re < -1e-9 ? 'is-key' : ''}>{fmt(s.amp.re)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig9-readout">
        <div>
          <dt>f(x) for this input</dt>
          <dd className={fx ? 'is-key' : ''}>{fx}</dd>
        </div>
        <div>
          <dt>Sign on the input</dt>
          <dd className={overall < 0 ? 'is-key' : ''}>{overall < 0 ? 'minus' : 'plus'}</dd>
        </div>
        <div>
          <dt>Target before, Bloch x</dt>
          <dd>{fmt(targetBefore.x)}</dd>
        </div>
        <div>
          <dt>Target after, Bloch x</dt>
          <dd>{fmt(target.x)}</dd>
        </div>
      </dl>

      <p className={`fig9-verdict${overall < 0 ? ' is-on' : ''}`}>
        {fx === 1
          ? 'f(x) is 1, and the input picked up a minus sign. The target went in as |−⟩ and came out as |−⟩, unchanged, so the answer was not stored anywhere: it was kicked back onto the wire the oracle was not supposed to be writing to.'
          : 'f(x) is 0, so there is no sign and nothing at all has changed. The target is still |−⟩, which is the same reading as the other case, and that is the point: the target never carries the answer.'}
      </p>

      <p className="fig9-note">
        The reason is one line of arithmetic. Flipping |−⟩ gives back |−⟩ with a
        minus in front, so the oracle multiplies the whole term by <b>(-1) to
        the power f(x)</b>, and a factor in front of a product can be read as
        belonging to either wire. Written on the input, it is a phase the next
        gates can act on.
      </p>
    </div>
  )
}
