import { useState } from 'react'
import { analyticQft, phaseDegrees } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the transform as a matrix, so the word Fourier stops being a label.
 *
 * A reader arriving here has been told the QFT is a Fourier transform and has
 * no way to check it. The check is short: write down what the transform does
 * to each basis state, stack those as columns, and the result is the discrete
 * Fourier matrix, entry (k, x) being a root of unity to the power k times x.
 * That is not an analogy. It is the same matrix a signal processing course
 * writes down.
 *
 * Each cell is drawn as a phase, coloured by angle rather than labelled with a
 * number, because the content of the matrix is a pattern and 64 numbers hide
 * it. The row and column highlighting is what makes the structure legible:
 * row 0 is flat, row 1 makes one turn, row k makes k turns, and that is the
 * whole matrix.
 *
 * Selecting a column also states the point the next part builds on: a column
 * is the output for one input, and it is exactly the fan of arrows the last
 * figure drew.
 */
export default function DftMatrix() {
  const [n, setN] = useState(3)
  const [pick, setPick] = useState({ k: 1, x: 1 })

  const size = 2 ** n
  const columns = Array.from({ length: size }, (_, x) => analyticQft(x, n))

  // Hue from the phase. This is the one place in the chapter where colour
  // carries a value rather than a category, and it is exactly the case the
  // design system allows it: the quantity is an angle, and an angle is what a
  // hue wheel represents without distortion.
  const cellStyle = (deg) => ({
    background: `hsl(${deg.toFixed(0)} 70% 55% / 0.85)`,
  })

  const chosen = columns[pick.x][pick.k]
  const chosenDeg = phaseDegrees(chosen)
  const turns = ((pick.k * pick.x) % size) / size

  return (
    <div className="fig10-panel fig-qft-matrix">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b>, so the matrix is <b>{size} by {size}</b></span>
        <input
          type="range"
          min="1"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setPick({ k: Math.min(pick.k, 2 ** next - 1), x: Math.min(pick.x, 2 ** next - 1) })
          }}
          aria-valuetext={`n ${n} qubits, matrix ${size} by ${size}`}
        />
      </label>

      <div
        className="fig-qft-grid"
        style={{ gridTemplateColumns: `1.6rem repeat(${size}, 1fr)` }}
        role="img"
        aria-label="The discrete Fourier matrix, each entry drawn as a phase"
      >
        <span className="fig-qft-grid-corner">k\x</span>
        {Array.from({ length: size }, (_, x) => (
          <span className={`fig-qft-grid-head${x === pick.x ? ' is-on' : ''}`} key={`h${x}`}>{x}</span>
        ))}
        {/* Flattened rather than nested in fragments: the grid is one CSS grid,
            so its cells have to be its direct children, and a fragment cannot
            carry the key each row would otherwise need. */}
        {Array.from({ length: size }, (_, k) => [
          <span className={`fig-qft-grid-head${k === pick.k ? ' is-on' : ''}`} key={`r${k}`}>{k}</span>,
          ...Array.from({ length: size }, (_, x) => (
            <button
              type="button"
              key={`${k}:${x}`}
              className={`fig-qft-cell${k === pick.k && x === pick.x ? ' is-picked' : ''}${k === pick.k || x === pick.x ? ' is-lit' : ''}`}
              style={cellStyle(phaseDegrees(columns[x][k]))}
              onClick={() => setPick({ k, x })}
              aria-label={`row ${k}, column ${x}`}
            />
          )),
        ])}
      </div>
      <p className="fig10-label">
        Hue is the phase of that entry. Select any cell to read it.
      </p>

      <dl className="fig10-readout">
        <div>
          <dt>Entry</dt>
          <dd className="is-key">k = {pick.k}, x = {pick.x}</dd>
        </div>
        <div>
          <dt>Its value</dt>
          <dd>e to the 2 pi i times {pick.k * pick.x} over {size}</dd>
        </div>
        <div>
          <dt>As an angle</dt>
          <dd className="is-key">{Math.round(chosenDeg)} degrees, or {turns.toFixed(3)} of a turn</dd>
        </div>
        <div>
          <dt>Its magnitude</dt>
          <dd>{(1 / Math.sqrt(size)).toFixed(4)}, like every other entry</dd>
        </div>
      </dl>
      <SettledReadout text={`Entry k ${pick.k}, x ${pick.x}: ${Math.round(chosenDeg)} degrees, ${turns.toFixed(3)} of a turn`} />

      <p className="fig10-verdict is-on">
        Row 0 is flat and every other row winds. Row k makes exactly k turns
        across the row, which is the definition of the discrete Fourier matrix
        and the reason the transform is called one. Column x is the output for
        the input x, which is the fan of arrows the last figure drew.
      </p>

      <p className="fig10-note">
        The matrix is unitary, which is what lets it be a quantum gate at all:
        its rows are orthogonal and each has length 1. It is also its own kind
        of basis change, from the computational basis into what is usually
        called the Fourier basis. Part 03 gives that basis a much more useful
        description.
      </p>
    </div>
  )
}
