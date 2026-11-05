import { useState } from 'react'
import { countingProbs, bestEstimate, isExact, successProbability, binaryDigits } from './qpe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the grid the register can hold, and what happens between its lines.
 *
 * An n qubit counting register has 2^n possible readings and nothing in
 * between. So there are exactly 2^n phases it can report, they are evenly
 * spaced, and the algorithm is exact on those and approximate everywhere else.
 *
 * The ruler along the top is that grid. Drag phi onto a tick and the histogram
 * is a single bar at 100 percent. Drag it off a tick and the bar shortens,
 * its neighbour grows, and a long tail appears across every other outcome.
 *
 * Two things are worth watching while dragging. The peak stays on the nearest
 * tick over almost the whole range, which is why the algorithm is still useful
 * when phi is not representable. And the worst place to be is exactly halfway
 * between two ticks, where the two candidates are level and neither is much
 * better than a coin toss between them.
 *
 * Adding a qubit halves the spacing of the grid. That is the sense in which
 * precision is exponential in the register size, and it is worth being precise
 * about: each qubit doubles the number of ticks, not the accuracy of one
 * reading.
 */
export default function PhaseGrid() {
  const [n, setN] = useState(3)
  const [phi, setPhi] = useState(0.25)

  const size = 2 ** n
  const probs = countingProbs(phi, n)
  const estimate = bestEstimate(phi, n)
  const exact = isExact(phi, n)
  const success = successProbability(phi, n)
  const peak = Math.max(...probs.map((p) => p.p))

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>Counting qubits n = <b>{n}</b>, so the register holds {size} values</span>
        <input
          type="range"
          min="2"
          max="5"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} counting qubits, ${size} values`}
        />
      </label>

      <label className="fig11-slider">
        <span>
          phi = <b>{phi.toFixed(3)}</b>, in binary {binaryDigits(phi, 8)}
        </span>
        <input
          type="range"
          min="0"
          max="0.999"
          step="0.001"
          value={phi}
          onChange={(e) => setPhi(Number(e.target.value))}
          aria-valuetext={`phi ${phi.toFixed(3)}`}
        />
      </label>

      <svg viewBox="0 0 300 34" className="fig-qpe-ruler" role="img" aria-label="Values the register can hold">
        <line className="fig11-axis" x1="6" y1="22" x2="294" y2="22" />
        {Array.from({ length: size }, (_, k) => (
          <g key={k}>
            <line
              className={`fig11-axis${k === estimate.k ? '' : ' is-faint'}`}
              x1={6 + (k / size) * 288}
              y1="15"
              x2={6 + (k / size) * 288}
              y2="29"
            />
          </g>
        ))}
        <polygon
          className="fig-qpe-marker"
          points={`${6 + phi * 288},13 ${2 + phi * 288},4 ${10 + phi * 288},4`}
        />
        <text className="fig11-axis-label" x="6" y="10">0</text>
        <text className="fig11-axis-label" x="278" y="10">1</text>
      </svg>
      <p className="fig11-label">
        Every tick is a value the register can report. The arrow is phi.
      </p>

      <div className="fig-qpe-bars" role="img" aria-label="Distribution of readings">
        {probs.map(({ k, p }) => (
          <div className="fig-qpe-bar-col" key={k}>
            <div className="fig-qpe-bar-track">
              <span
                className={`fig-qpe-bar${k === estimate.k ? ' is-peak' : ''}`}
                style={{ height: `${(p / Math.max(peak, 1e-9)) * 100}%` }}
              />
            </div>
            {n <= 4 && <span className="fig-qpe-bar-tick">{k}</span>}
          </div>
        ))}
      </div>

      <dl className="fig11-readout">
        <div>
          <dt>Nearest value the register holds</dt>
          <dd className="is-key">{estimate.k} over {size}, which is {estimate.value.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Chance of reading it</dt>
          <dd className={success > 0.5 ? 'is-key' : 'is-bad'}>{(success * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Spacing of the grid</dt>
          <dd>1 over {size}, which is {(1 / size).toFixed(4)}</dd>
        </div>
        <div>
          <dt>Error if it reads that value</dt>
          <dd>{estimate.error.toFixed(4)}</dd>
        </div>
      </dl>
      <SettledReadout
        text={`Nearest value ${estimate.k} over ${size}, which is ${estimate.value.toFixed(4)}. Chance of reading it ${(success * 100).toFixed(1)} percent.`}
      />

      <p className={`fig11-verdict${exact ? ' is-on' : ' is-warn'}`}>
        {exact
          ? `phi sits exactly on a tick, so every other outcome cancels completely and the answer comes back with certainty. This is the case the algorithm is usually shown with, and it is the rare one.`
          : `phi sits between two ticks, so the amplitudes no longer cancel anywhere and every outcome has some probability. The nearest tick is still the most likely by a wide margin, at ${(success * 100).toFixed(1)} percent.`}
      </p>

      <p className="fig11-note">
        Add a qubit and the grid doubles. That is the exponential in the usual
        claim, and it is exponential in the number of qubits rather than in
        anything the machine has to work harder at: the resolution is 1 over
        2<sup>n</sup> by construction.
      </p>
    </div>
  )
}
