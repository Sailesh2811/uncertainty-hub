import { useState } from 'react'
import { KEY_SIZES, costRow } from './shor.js'

/**
 * Fig. - the wall RSA is built on, and the ramp that goes round it.
 *
 * The temptation here is to draw two curves and let the reader admire the gap.
 * That teaches nothing, because both axes span thirty orders of magnitude and
 * a log plot makes every exponential look like a straight line. So the figure
 * is a pair of sentences with numbers in them instead: how long the best known
 * classical method takes, and how long the quantum one takes, at a key size
 * the reader picks.
 *
 * The row worth stopping on is 512 bits against 1024. Doubling the key
 * multiplies the classical work by about ten million and the quantum work by
 * about eight. That ratio is the entire subject.
 */

function years(value) {
  if (value < 1 / 365 / 24 / 60) return 'under a minute'
  if (value < 1 / 365 / 24) return `${(value * 365 * 24 * 60).toFixed(0)} minutes`
  if (value < 1 / 365) return `${(value * 365 * 24).toFixed(1)} hours`
  if (value < 1) return `${(value * 365).toFixed(0)} days`
  if (value < 1e6) return `${value.toLocaleString(undefined, { maximumFractionDigits: 0 })} years`
  return `${value.toExponential(1)} years`
}

function hours(value) {
  if (value < 1 / 60) return 'under a minute'
  if (value < 1) return `${(value * 60).toFixed(0)} minutes`
  if (value < 48) return `${value.toFixed(1)} hours`
  return `${(value / 24).toFixed(1)} days`
}

export default function FactoringWall() {
  const [bits, setBits] = useState(2048)
  const row = costRow(bits)
  const previous = costRow(Math.max(bits / 2, 15))
  const classicalRatio = row.classicalOps / previous.classicalOps
  const quantumRatio = row.toffoli / previous.toffoli

  return (
    <div className="fig12-panel fig-shor-wall">
      <div className="fig12-chips" role="group" aria-label="Key size in bits">
        {KEY_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            className={`fig12-chip${size === bits ? ' is-active' : ''}`}
            onClick={() => setBits(size)}
          >
            {size} bit
          </button>
        ))}
      </div>

      <table className="fig12-table fig-shor-wall-table">
        <thead>
          <tr>
            <th scope="col">Method</th>
            <th scope="col">Operations</th>
            <th scope="col">Time</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Number field sieve</th>
            <td>{row.classicalOps.toExponential(1)}</td>
            <td className="is-neg">{years(row.classicalYears)}</td>
          </tr>
          <tr>
            <th scope="row">Shor, on a machine that does not exist</th>
            <td>{row.toffoli.toExponential(1)} Toffoli</td>
            <td className="is-key">{hours(row.hours)}</td>
          </tr>
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Doubling the key multiplies the sieve by</dt>
          <dd className="is-bad">{classicalRatio.toExponential(1)}</dd>
        </div>
        <div>
          <dt>And multiplies Shor by</dt>
          <dd className="is-key">{quantumRatio.toFixed(1)}</dd>
        </div>
        <div>
          <dt>Logical qubits needed</dt>
          <dd>{Math.round(row.logicalQubits).toLocaleString()}</dd>
        </div>
        <div>
          <dt>Physical qubits, at 3000 each</dt>
          <dd>{Math.round(row.physicalQubits).toLocaleString()}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Classical work grows faster than any power of the key length. Quantum
        work grows as the cube of it. Both numbers are formulas rather than
        measurements, and the second one describes hardware nobody has built.
      </p>

      <p className="fig12-note">
        The sieve figure is the standard heuristic cost of the general number
        field sieve, run on a machine doing a million million operations a
        second. The quantum figure is the Gidney and Ekera construction, at a
        hundred thousand Toffoli gates a second. Part 09 pulls both apart.
      </p>
    </div>
  )
}
