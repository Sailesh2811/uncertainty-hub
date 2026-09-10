import { useState } from 'react'
import { oraclesFor } from './deutsch.js'

/**
 * Fig. — why the oracle is an XOR and not an assignment.
 *
 * A reader meeting U_f for the first time nearly always reads the target wire
 * as an output slot: put the answer there. The chapter cannot let that stand,
 * because it is the reason the target has to be prepared in |−⟩ two parts
 * later, and a reader who thinks the target is an output slot will find that
 * preparation arbitrary.
 *
 * So the figure puts the two candidate rules side by side on the same truth
 * table and lets the reader break one of them. Overwrite sends two different
 * rows to the same row, which no unitary can do, and the figure says which two
 * rows collided rather than asserting the rule. XOR sends every row somewhere
 * different, and running it twice comes back to the start.
 *
 * Rows are |x>|y> with y the target. The oracle is picked from the same list
 * the whole chapter uses, so the reader is looking at a gate they will meet
 * again in the next three figures.
 */
export default function OracleAsGate() {
  const [pick, setPick] = useState('balanced_first')
  const [rule, setRule] = useState('xor')

  const n = 2
  const options = oraclesFor(n).filter((o) => !o.illegal)
  const oracle = options.find((o) => o.id === pick) ?? options[0]

  const rows = []
  for (let x = 0; x < 2 ** n; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      const fx = oracle.f(x, n)
      const outY = rule === 'xor' ? (y ^ fx) : fx
      rows.push({ x, y, fx, outY, key: `${x}:${y}` })
    }
  }

  // Which output rows are reached by more than one input row. Under overwrite
  // this is never empty, and naming the collision is the whole demonstration.
  const hits = new Map()
  for (const r of rows) {
    const out = `${r.x}:${r.outY}`
    hits.set(out, (hits.get(out) ?? 0) + 1)
  }
  const collided = rows.filter((r) => hits.get(`${r.x}:${r.outY}`) > 1)
  const reversible = collided.length === 0

  const bits = (x) => x.toString(2).padStart(n, '0')

  return (
    <div className="fig9-panel fig-dj-gate">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}`}
            onClick={() => setPick(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="fig9-chips" role="group" aria-label="Rule for the target wire">
        <button
          type="button"
          className={`fig9-chip${rule === 'xor' ? ' is-active' : ''}`}
          onClick={() => setRule('xor')}
        >
          y becomes y XOR f(x)
        </button>
        <button
          type="button"
          className={`fig9-chip${rule === 'set' ? ' is-active' : ''}`}
          onClick={() => setRule('set')}
        >
          y becomes f(x)
        </button>
      </div>

      <table className="fig9-table fig-dj-gate-table">
        <thead>
          <tr>
            <th>in: x</th>
            <th>in: y</th>
            <th>f(x)</th>
            <th>out: x</th>
            <th>out: y</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const bad = hits.get(`${r.x}:${r.outY}`) > 1
            return (
              <tr key={r.key} className={bad ? 'is-off' : ''}>
                <td>{bits(r.x)}</td>
                <td>{r.y}</td>
                <td>{r.fx}</td>
                <td>{bits(r.x)}</td>
                <td className={bad ? 'is-key' : ''}>{r.outY}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className={`fig9-verdict${reversible ? ' is-on' : ' is-warn'}`}>
        {reversible
          ? 'Every input row lands on a different output row, so the table can be read backwards and the gate is reversible. Applying it twice returns every row to where it started, because y XOR f(x) XOR f(x) is y.'
          : `Two input rows land on the same output row: x = ${bits(collided[0].x)} with y = 0 and y = 1 both end at y = ${collided[0].outY}. Once you are there you cannot say which one you came from, the step cannot be undone, and no unitary does this.`}
      </p>

      <p className="fig9-note">
        This is why the target is written with an XOR rather than assigned. The
        XOR keeps the old value of y in play, which is what makes the step
        undoable, and it is also what lets part 04 turn the answer into a sign
        instead of a stored bit.
      </p>
    </div>
  )
}
