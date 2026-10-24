import { useMemo } from 'react'
import { circuitUnitary, unitaryUnavailable, basisLabel } from '../../lib/quantum/unitary.js'
import { fmtComplex } from '../../lib/quantum/analysis.js'

// The circuit's matrix as a table: columns are inputs, rows are outputs, each
// cell an amplitude. Ink weight is |u|, so the shape of the matrix (a
// permutation, a block, a dense Hadamard) reads at a glance; the number is in
// the cell up to three qubits and in the cell's title at four, where 256 cells
// of text would be a wall. Hue stays out of it: the palette reserves colour
// for meaning, and a matrix entry is a number.
export default function UnitaryPanel({ circuit }) {
  const reason = unitaryUnavailable(circuit)
  const U = useMemo(() => (reason ? null : circuitUnitary(circuit)), [circuit, reason])

  if (reason) return <div className="cs-empty">{reason}</div>
  if (!U) return null

  const n = circuit.numQubits
  const dim = U.length
  const showValues = n <= 3
  const label = (i) => `|${basisLabel(i, n)}⟩`

  return (
    <div className="cs-unitary">
      <div className="cs-unitary-scroll">
        <table className={`cs-unitary-table${showValues ? '' : ' is-dense'}`}>
          <caption className="sr-only">
            The circuit as a {dim} by {dim} matrix. Columns are input basis states, rows are output basis states.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="cs-unitary-corner"><span aria-hidden="true">out \ in</span></th>
              {U.map((_, c) => <th key={c} scope="col">{label(c)}</th>)}
            </tr>
          </thead>
          <tbody>
            {U.map((row, r) => (
              <tr key={r}>
                <th scope="row">{label(r)}</th>
                {row.map((z, c) => {
                  const mag = Math.hypot(z.re, z.im)
                  const text = mag < 1e-9 ? '0' : fmtComplex(z.re, z.im, 2)
                  return (
                    <td
                      key={c}
                      className={mag < 1e-9 ? 'is-zero' : undefined}
                      style={{ '--u-mag': mag.toFixed(3) }}
                      title={`${label(c)} → ${label(r)}: ${fmtComplex(z.re, z.im, 4)}`}
                    >
                      {showValues ? text : <span className="sr-only">{text}</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="cs-caption">
        Column {label(0)} is what the gates do to {label(0)}, and so on for each input. The starting
        states on the canvas are inputs, so they are not part of the matrix. Every column has length 1,
        because the circuit is unitary.
      </p>
    </div>
  )
}
