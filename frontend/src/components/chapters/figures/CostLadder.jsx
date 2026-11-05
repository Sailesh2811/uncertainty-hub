import { useState } from 'react'
import { totalApplications, decodeGateCount } from './qpe.js'

/**
 * Fig. — where the bill actually goes.
 *
 * A reader who has just watched the circuit work will price it by counting the
 * boxes: n Hadamards, n controlled operations, then a transform that costs
 * about n squared over two gates. All of that is small, and all of it is the
 * cheap half.
 *
 * The expensive half is hidden inside one of those boxes. Counting qubit j
 * does not apply U once, it applies U 2^j times, so the register as a whole
 * applies U 2^n minus 1 times. Add a counting qubit and that number doubles.
 * The precision is exponential in n and so is the work, which is the honest
 * version of the usual claim.
 *
 * The table makes the two columns sit next to each other, because the ratio is
 * the point. At n = 10 the readout is about 60 gates and the kickbacks are
 * over a thousand applications of U, each of which is itself a circuit.
 *
 * The escape hatch is real and is worth naming: when U^(2^j) has a short
 * circuit of its own, the doubling costs nothing. That is exactly the case in
 * Shor's algorithm, where U is modular multiplication and U^(2^j) is modular
 * multiplication by a constant that classical arithmetic works out in advance.
 */
export default function CostLadder() {
  const [n, setN] = useState(6)

  const rows = [2, 4, 6, 8, 10, 12].map((size) => ({
    n: size,
    applications: totalApplications(size),
    gates: decodeGateCount(size),
    resolution: 1 / 2 ** size,
  }))

  const applications = totalApplications(n)
  const gates = decodeGateCount(n)

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>Counting qubits n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="12"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} counting qubits, ${applications.toLocaleString()} applications of U, ${gates} readout gates`}
        />
      </label>

      <dl className="fig11-readout">
        <div>
          <dt>Resolution</dt>
          <dd className="is-key">1 over {2 ** n}, which is {(1 / 2 ** n).toFixed(6)}</dd>
        </div>
        <div>
          <dt>Applications of U</dt>
          <dd className="is-bad">{applications.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Gates in the readout</dt>
          <dd>{gates}</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>{Math.round(applications / gates).toLocaleString()} applications per readout gate</dd>
        </div>
      </dl>

      <table className="fig11-table">
        <thead>
          <tr>
            <th scope="col">n</th>
            <th scope="col">Resolution</th>
            <th scope="col">Applications of U</th>
            <th scope="col">Readout gates</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.n} className={row.n === n ? 'is-current' : ''}>
              <th scope="row">{row.n}</th>
              <td>1 / {2 ** row.n}</td>
              <td className="is-key">{row.applications.toLocaleString()}</td>
              <td>{row.gates}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig11-verdict is-warn">
        The readout grows like n squared and the kickbacks grow like 2<sup>n</sup>. Every
        counting qubit you add doubles the total amount of work U has to do, so
        the depth of the circuit, not the width, is what limits the precision on
        real hardware.
      </p>

      <p className="fig11-note">
        This is only fatal when U<sup>2<sup>j</sup></sup> has to be built by repeating U. When the
        power has a short circuit of its own the doubling is free, and that is
        the case in the one application everybody quotes: in Shor's algorithm U
        is multiplication modulo N, and U<sup>2<sup>j</sup></sup> is multiplication by a constant
        that can be squared classically before the circuit is ever written.
      </p>
    </div>
  )
}
