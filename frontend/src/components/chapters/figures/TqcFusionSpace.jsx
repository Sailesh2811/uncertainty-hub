import { useMemo, useState } from 'react'
import { ANYON_COUNTS, QUANTUM_DIMENSION, fusionGrowth, fusionSpaceDim } from './topological.js'

/**
 * Fig. - where the qubit actually is.
 *
 * The left half draws the anyons and the one fact that matters about them:
 * every pair has a fusion channel, and for four anyons there are exactly two
 * consistent assignments of those channels. Two states is one qubit, and it
 * is not stored on any of the four particles. It is stored in which of the
 * two assignments the system is in, which no single anyon knows.
 *
 * The right half counts that space as the number of anyons grows, for both
 * models the chapter uses. The counts are exact integers, and the ratio
 * between consecutive counts is the anyon's quantum dimension, which is the
 * number the phrase "sqrt(2) states per anyon" is pointing at.
 */

const W = 320
const H = 150
const PAD_L = 34
const PAD_B = 24

export default function TqcFusionSpace() {
  const [countIndex, setCountIndex] = useState(1)
  const n = ANYON_COUNTS[countIndex]

  const rows = useMemo(() => fusionGrowth(), [])
  const ising = fusionSpaceDim('ising', n).vacuum
  const fib = fusionSpaceDim('fibonacci', n).vacuum

  const maxLog = Math.log2(rows.at(-1).fibonacci)
  const xPix = (i) => PAD_L + (i / (rows.length - 1)) * (W - PAD_L - 12)
  const yPix = (dim) => H - PAD_B - (Math.log2(Math.max(dim, 1)) / maxLog) * (H - PAD_B - 14)

  const line = (key) => rows.map((r, i) => `${xPix(i)},${yPix(r[key])}`).join(' ')

  return (
    <div className="fig12-panel fig-tqc-fusion">
      <div className="fig12-chips" role="group" aria-label="How many anyons">
        {ANYON_COUNTS.map((value, i) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${i === countIndex ? ' is-active' : ''}`}
            onClick={() => setCountIndex(i)}
          >
            {value} anyons
          </button>
        ))}
      </div>

      <svg
        className="fig-tqc-fusion-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Dimension of the fusion space against the number of anyons, on a logarithmic scale"
      >
        {[1, 2, 4, 8, 16, 32].filter((d) => Math.log2(d) <= maxLog).map((d) => (
          <g key={d}>
            <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(d)} x2={W - 12} y2={yPix(d)} />
            <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(d) + 3} textAnchor="end">{d}</text>
          </g>
        ))}

        <polyline className="fig-tqc-fusion-line is-fib" points={line('fibonacci')} />
        <polyline className="fig-tqc-fusion-line is-ising" points={line('ising')} />

        {rows.map((r, i) => (
          <g key={r.n}>
            <circle
              className={`fig-tqc-fusion-dot is-fib${r.n === n ? ' is-current' : ''}`}
              cx={xPix(i)} cy={yPix(r.fibonacci)} r={r.n === n ? 4 : 2.4}
            />
            <circle
              className={`fig-tqc-fusion-dot is-ising${r.n === n ? ' is-current' : ''}`}
              cx={xPix(i)} cy={yPix(r.ising)} r={r.n === n ? 4 : 2.4}
            />
            <text className="fig12-axis-label" x={xPix(i)} y={H - 8} textAnchor="middle">{r.n}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">
        Number of anyons along the bottom. The number of states they share up
        the side, on a log scale. <b>Ising</b> is the lower line, <b>Fibonacci</b>{' '}
        the upper one.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Ising, {n} anyons</dt>
          <dd className="is-key">{ising} state{ising === 1 ? '' : 's'}</dd>
        </div>
        <div>
          <dt>Fibonacci, {n} anyons</dt>
          <dd className="is-key">{fib} state{fib === 1 ? '' : 's'}</dd>
        </div>
        <div>
          <dt>Qubits encoded</dt>
          <dd>{Math.floor(Math.log2(Math.max(ising, 1)))} and {Math.floor(Math.log2(Math.max(fib, 1)))}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Four anyons give two states in both models, which is exactly one
        qubit. Read that carefully: the qubit is not one of the four
        particles, and it is not shared out among them either. It is which of
        the two allowed fusion outcomes the whole set is in. Measure any one
        anyon on its own and you learn nothing about it.
      </p>

      <p className="fig12-note">
        The growth rate is the anyon{"'"}s quantum dimension: {QUANTUM_DIMENSION.ising.toFixed(3)}{' '}
        states per Ising anyon and {QUANTUM_DIMENSION.fibonacci.toFixed(3)} per Fibonacci
        anyon. The Fibonacci counts are the Fibonacci numbers themselves,
        which is where the anyon gets its name. That the dimension is not a
        whole number per particle is the clearest sign that these are not
        ordinary particles carrying ordinary internal states.
      </p>
    </div>
  )
}
