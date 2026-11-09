import { useState } from 'react'
import { qftGateCount, fftCost } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the cost, and the comparison that has to be made carefully.
 *
 * The gate count is easy and worth having exactly: n Hadamards, one rotation
 * for every pair of qubits, and a handful of swaps. That is n(n+1)/2 plus the
 * swaps, so it is quadratic in the number of qubits.
 *
 * The comparison is where every account of this algorithm goes wrong. The
 * classical FFT costs about N log N where N is the length of the vector, and
 * the QFT costs about n^2 where n is the number of qubits, and N is 2^n. Set
 * those side by side and the QFT looks exponentially faster.
 *
 * It is not, and the figure says so on the same screen as the numbers rather
 * than leaving the correction to the prose. The two costs are not costs of the
 * same job: the FFT hands you N numbers and the QFT does not hand you
 * anything. Part 07 is where that is demonstrated. Here the figure just
 * refuses to draw the conclusion the shape of the curves is inviting.
 *
 * The swap row is separate because those gates are free in practice: a swap at
 * the end of a circuit is relabelling, and a compiler removes it.
 */
export default function GateCount() {
  const [n, setN] = useState(8)

  const counts = qftGateCount(n)
  const rows = [4, 8, 12, 16, 20].map((size) => ({
    n: size,
    qft: qftGateCount(size).total,
    fft: fftCost(size),
    states: 2 ** size,
  }))

  return (
    <div className="fig10-panel fig-qft-cost">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b>, so N = <b>{(2 ** n).toLocaleString()}</b></span>
        <input type="range" min="2" max="20" value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={`n ${n} qubits, N ${(2 ** n).toLocaleString()}`} />
      </label>

      <dl className="fig10-readout">
        <div>
          <dt>Hadamards</dt>
          <dd>{counts.hadamards}, one per wire</dd>
        </div>
        <div>
          <dt>Controlled rotations</dt>
          <dd className="is-key">{counts.rotations}, one per pair of wires</dd>
        </div>
        <div>
          <dt>Swaps</dt>
          <dd>{counts.swaps}, and a compiler removes them</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd className="is-key">{counts.total}</dd>
        </div>
      </dl>
      <SettledReadout text={`${n} qubits: ${counts.total} gates in total, ${counts.rotations} of them controlled rotations.`} />

      <table className="fig10-table fig-qft-cost-table">
        <thead>
          <tr>
            <th>n</th>
            <th>N = 2<sup>n</sup></th>
            <th>QFT gates</th>
            <th>FFT operations</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.n} className={row.n === n ? 'is-current' : ''}>
              <th scope="row">{row.n}</th>
              <td>{row.states.toLocaleString()}</td>
              <td className="is-key">{row.qft.toLocaleString()}</td>
              <td>{row.fft.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig10-verdict is-warn">
        Do not read the last two columns as a race. They are not costs of the
        same job. The FFT column is the price of transforming a vector of N
        numbers and being handed the N answers. The QFT column is the price of
        applying a rotation to a register, after which nobody has been handed
        anything. Part 07 is about that gap.
      </p>

      <p className="fig10-note">
        The honest statement of the cost is this: the QFT applies the Fourier
        matrix to <b>2<sup>n</sup> amplitudes using about n squared over two gates</b>,
        which is a real and remarkable fact about the circuit. Whether that
        buys you anything depends entirely on what you do with the register
        next, and on that question the gate count is silent.
      </p>
    </div>
  )
}
