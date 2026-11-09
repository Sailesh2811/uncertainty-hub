import { useState } from 'react'
import { KEY_SIZES, costRow } from './shor.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - where the work actually goes, and what a machine to do it looks like.
 *
 * Every column is a formula, and the formulas are named in the prose. The
 * reason to print them side by side is that the two halves of the algorithm
 * have completely different costs and the famous half is the cheap one. The
 * quantum Fourier transform is n squared gates. The modular exponentiation
 * that feeds it is n cubed, and it is the reason the resource estimates are
 * measured in millions of qubits.
 *
 * The two rates at the bottom are the ones that turn logical counts into
 * hardware, and they are the softest numbers on the page. Doubling either one
 * moves the whole table, which is why published estimates for the same
 * algorithm differ by an order of magnitude and why a resource estimate is
 * only meaningful next to its assumptions.
 */

function fmt(value) {
  if (value >= 1e6) return value.toExponential(1)
  return Math.round(value).toLocaleString()
}

export default function CostTable() {
  const [perLogical, setPerLogical] = useState(3000)
  const [rate, setRate] = useState(5)

  const rows = KEY_SIZES.map((bits) => costRow(bits, {
    physicalPerLogical: perLogical,
    toffoliPerSecond: 10 ** rate,
  }))

  return (
    <div className="fig12-panel fig-shor-cost">
      <table className="fig12-table fig-shor-cost-table">
        <thead>
          <tr>
            <th scope="col">Key</th>
            <th scope="col">Logical qubits</th>
            <th scope="col">Toffoli gates</th>
            <th scope="col">Physical qubits</th>
            <th scope="col">Run time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.bits} className={row.bits === 2048 ? 'is-current' : ''}>
              <th scope="row">{row.bits} bit</th>
              <td>{fmt(row.logicalQubits)}</td>
              <td>{row.toffoli.toExponential(1)}</td>
              <td>{fmt(row.physicalQubits)}</td>
              <td className={row.hours < 24 ? 'is-key' : ''}>
                {row.hours < 1 ? `${(row.hours * 60).toFixed(0)} min` : `${row.hours.toFixed(1)} h`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <label className="fig12-slider">
        <span>Physical qubits per logical qubit: <b>{perLogical}</b></span>
        <input
          type="range"
          min="100"
          max="10000"
          step="100"
          value={perLogical}
          onChange={(e) => setPerLogical(Number(e.target.value))}
          aria-valuetext={`${perLogical} physical qubits per logical qubit`}
        />
      </label>

      <label className="fig12-slider">
        <span>Toffoli gates per second: <b>10<sup>{rate}</sup></b></span>
        <input
          type="range"
          min="3"
          max="7"
          value={rate}
          onChange={(e) => setRate(Number(e.target.value))}
          aria-valuetext={`10 to the ${rate} Toffoli gates per second`}
        />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>2048 bit, physical qubits</dt>
          <dd className="is-key">{fmt(costRow(2048, { physicalPerLogical: perLogical }).physicalQubits)}</dd>
        </div>
        <div>
          <dt>2048 bit, run time</dt>
          <dd>{costRow(2048, { toffoliPerSecond: 10 ** rate }).hours.toFixed(1)} hours</dd>
        </div>
        <div>
          <dt>Largest device built to date</dt>
          <dd className="is-bad">about 10<sup>3</sup> physical qubits</dd>
        </div>
        <div>
          <dt>Of the circuit that is Fourier work</dt>
          <dd>under one percent</dd>
        </div>
      </dl>
      <SettledReadout text={`2048 bit key: ${fmt(costRow(2048, { physicalPerLogical: perLogical }).physicalQubits)} physical qubits, run time ${costRow(2048, { toffoliPerSecond: 10 ** rate }).hours.toFixed(1)} hours`} />

      <p className="fig12-verdict is-warn">
        Drag either slider and the answer moves by an order of magnitude. That
        is not sloppiness in the estimate, it is the estimate: the algorithm is
        fixed and the machine is not, so a resource number only means something
        alongside the error rate and the cycle time it assumed.
      </p>

      <p className="fig12-note">
        Logical qubits and Toffoli counts follow the Gidney and Ekera 2019
        construction: about 3n qubits and about 0.3 n cubed Toffoli gates for an
        n bit modulus. The physical conversion assumes a surface code patch plus
        its share of the magic state factories, which is where most of the
        hardware in any such estimate goes.
      </p>
    </div>
  )
}
