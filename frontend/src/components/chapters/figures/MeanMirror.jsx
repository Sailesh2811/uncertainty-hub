import { useState } from 'react'
import AmplitudeBars from './AmplitudeBars.jsx'
import { amplitudeSteps, meanOf } from './grover.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — reflect about the mean, with the arithmetic printed next to it.
 *
 * The diffusion step is one line of arithmetic, a becomes 2m - a, and it is
 * usually presented as a matrix instead, which hides the only thing a reader
 * needs: the mean was dragged down by the one negative entry, so reflecting
 * about it moves that entry much further than it moves anything else.
 *
 * So the figure prints the mean as a number and as a line across the chart,
 * and works the substitution for two entries side by side. One of them is the
 * marked candidate and one is an ordinary one, because the asymmetry between
 * those two numbers is the whole mechanism and it is invisible if only one is
 * shown.
 *
 * The N control matters more than it looks. At N = 4 the marked amplitude goes
 * straight to 1 and the reader concludes the step is a magic wand. At N = 32
 * the same step yields a small climb, which is what makes the next part, and
 * its square root, necessary.
 */
export default function MeanMirror() {
  const [n, setN] = useState(3)
  const [after, setAfter] = useState(false)

  const N = 2 ** n
  const target = 1
  const steps = amplitudeSteps(n, [target], 1)
  const before = steps[1].amplitudes
  const shown = after ? steps[2].amplitudes : before
  const mean = meanOf(before)

  const other = target === 0 ? 1 : 0
  const scale = Math.max(...steps[2].amplitudes.map(Math.abs), 0.6)

  return (
    <div className="fig12-panel fig-grv-mirror">
      <label className="fig12-slider">
        <span>Candidates N = <b>{N}</b>, one of them marked</span>
        <input
          type="range"
          min="2"
          max="5"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`N ${N} candidates`}
        />
      </label>

      <div className="fig12-chips" role="group" aria-label="Before or after the reflection">
        <button
          type="button"
          className={`fig12-chip${!after ? ' is-active' : ''}`}
          onClick={() => setAfter(false)}
        >
          After the oracle
        </button>
        <button
          type="button"
          className={`fig12-chip${after ? ' is-active' : ''}`}
          onClick={() => setAfter(true)}
        >
          After the reflection
        </button>
      </div>

      <AmplitudeBars
        amplitudes={shown}
        targets={[target]}
        mean={mean}
        max={scale}
        label="Amplitude of each candidate, with the mean drawn across it"
      />
      <p className="fig12-label">
        The horizontal line is the mean of the amplitudes before the reflection,
        which is <b>{mean.toFixed(3)}</b>.
      </p>
      <SettledReadout text={`N ${N}: mean ${mean.toFixed(3)}. The marked amplitude goes from ${before[target].toFixed(3)} to ${(2 * mean - before[target]).toFixed(3)}.`} />

      <ul className="fig-grv-sums">
        <li className="fig-grv-sum is-marked">
          <span className="fig-grv-sum-who">Candidate {target}, the marked one</span>
          <span className="fig-grv-sum-math">
            2 × {mean.toFixed(3)} − ({before[target].toFixed(3)}) = {(2 * mean - before[target]).toFixed(3)}
          </span>
          <span className="fig-grv-sum-note">
            It was below the mean by {Math.abs(before[target] - mean).toFixed(3)}, so it comes out
            above by the same amount.
          </span>
        </li>
        <li className="fig-grv-sum">
          <span className="fig-grv-sum-who">Candidate {other}, an ordinary one</span>
          <span className="fig-grv-sum-math">
            2 × {mean.toFixed(3)} − {before[other].toFixed(3)} = {(2 * mean - before[other]).toFixed(3)}
          </span>
          <span className="fig-grv-sum-note">
            It was barely above the mean, so it barely moves, and it moves down.
          </span>
        </li>
      </ul>

      <dl className="fig12-readout">
        <div>
          <dt>Marked probability before</dt>
          <dd>{(before[target] ** 2 * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Marked probability after</dt>
          <dd className="is-key">{(steps[2].amplitudes[target] ** 2 * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Gained in one iteration</dt>
          <dd>{((steps[2].amplitudes[target] ** 2 - before[target] ** 2) * 100).toFixed(1)} points</dd>
        </div>
        <div>
          <dt>Total probability</dt>
          <dd>{shown.reduce((t, a) => t + a * a, 0).toFixed(3)}, always</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Nothing was added. The marked candidate climbed because every other
        candidate went down a little, and the total stays at 1 because the
        reflection is a legal quantum operation.
      </p>

      <p className="fig12-note">
        Raise N and watch the gain per iteration shrink. At N = 4 one iteration
        finishes the job exactly. At N = 32 it lifts the answer from 3 percent
        to about 26, which is why the next part has to count iterations.
      </p>
    </div>
  )
}
