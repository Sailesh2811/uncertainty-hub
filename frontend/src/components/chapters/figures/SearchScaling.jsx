import { useState } from 'react'
import { scalingRow, humanCount } from './grover.js'

/**
 * Fig. — how big the win actually is, at sizes worth caring about.
 *
 * A quadratic speedup is easy to say and hard to feel, and readers tend to put
 * it in the same box as Shor. Written out in queries the difference is plain:
 * exponential turns a 128 bit problem into a 7 bit one, while quadratic turns
 * it into a 64 bit one, and a 64 bit one is still out of reach.
 *
 * The second column of the readout is the part that gets left out elsewhere. A
 * Grover query is not one instruction. It is a full evaluation of the checking
 * function as a reversible circuit, running on error corrected hardware, and
 * the iterations cannot be run in parallel because each one needs the state the
 * last one produced. So the honest comparison is not 2^64 against 2^127, it is
 * 2^64 slow sequential steps against 2^127 fast parallel ones, and for AES-128
 * that gap does not close.
 *
 * Nothing here is an argument that Grover is useless. It is an argument that
 * the quadratic factor has to be spent on a problem where it is enough.
 */

// humanCount returns either a comma-grouped number or "about 2^NN" for the
// large counts. Render the exponent as a real superscript so the page carries
// no literal caret; the module (grover.js) and its test keep the "2^NN" form.
function Count({ value }) {
  const m = /^about 2\^(\d+)$/.exec(value)
  if (m) return <>about 2<sup>{m[1]}</sup></>
  return value
}

const ROWS = [
  { bits: 10, what: 'A thousand candidates' },
  { bits: 20, what: 'A million candidates' },
  { bits: 32, what: 'Every 32 bit value' },
  { bits: 64, what: 'A 64 bit key' },
  { bits: 128, what: 'An AES-128 key' },
]

export default function SearchScaling() {
  const [open, setOpen] = useState(1)

  const row = scalingRow(ROWS[open].bits)

  return (
    <div className="fig12-panel fig-grv-scale">
      <table className="fig12-table fig-grv-scale-table">
        <thead>
          <tr>
            <th>Search space</th>
            <th>Classical</th>
            <th>Grover</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, i) => {
            const s = scalingRow(r.bits)
            return (
              <tr key={r.bits} className={i === open ? 'is-current' : ''}>
                <th scope="row">
                  <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i)}>2<sup>{r.bits}</sup>, {r.what}</button>
                </th>
                <td><Count value={humanCount(s.classical)} /></td>
                <td className="is-key"><Count value={humanCount(s.quantum)} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig12-label">Select a row. Counts are oracle queries, not seconds.</p>

      <dl className="fig12-readout">
        <div>
          <dt>Classical queries</dt>
          <dd><Count value={humanCount(row.classical)} /></dd>
        </div>
        <div>
          <dt>Grover queries</dt>
          <dd className="is-key"><Count value={humanCount(row.quantum)} /></dd>
        </div>
        <div>
          <dt>Bits of work saved</dt>
          <dd>{(row.classicalBits - row.quantumBits).toFixed(0)} of {row.classicalBits.toFixed(0)}</dd>
        </div>
        <div>
          <dt>For scale, a polynomial algorithm</dt>
          <dd>about {(row.bits ** 2).toLocaleString('en-US')} steps</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${ROWS[open].bits >= 64 ? ' is-warn' : ' is-on'}`}>
        {ROWS[open].bits >= 64
          ? 'Halving the exponent is a real saving and it is not enough here. 2⁶⁴ sequential oracle calls on error corrected hardware is not a computation anyone can run, so a 128 bit key stays out of reach.'
          : 'At this size the saving is worth having. The quantum count is the square root of the classical one, and the constant in front of it is small.'}
      </p>

      <p className="fig12-note">
        Root N is also the floor, not just what this algorithm happens to
        achieve. Any quantum algorithm that only has the checker to work with
        needs at least about root N queries, so nothing better than Grover
        exists for this problem. That is unusual: for most quantum algorithms
        nobody knows whether a faster one is waiting.
      </p>
    </div>
  )
}
