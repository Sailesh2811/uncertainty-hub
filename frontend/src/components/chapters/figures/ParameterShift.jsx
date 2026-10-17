import { useMemo, useState } from 'react'
import { finiteDifference, gradient, mulberry32, noisyGradients, parameterShift } from './vqe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — two ways to get a slope, and what shot noise does to each.
 *
 * A reader who has met calculus will assume a gradient is estimated by moving
 * a little and dividing, and on a noisy device that is close to the worst
 * thing you can do. The energy at theta plus h and at theta minus h differ by
 * about 2 h times the slope, which is small; the noise on each of them does
 * not shrink with h at all. Divide a noisy difference by a small number and
 * the noise is what you get back.
 *
 * The parameter-shift rule avoids the whole problem. For a single rotation
 * gate the derivative is exactly half the difference between the energy a
 * quarter turn ahead and a quarter turn behind. Not an approximation: exact,
 * for any theta, with two ordinary circuit evaluations. The shift is huge, so
 * the difference being measured is large compared to the noise on it.
 *
 * The figure runs both estimators at a shot count the reader chooses, over
 * twelve independent repeats, and reports how far each lands from the true
 * slope. The comparison is the point, so both estimators are fed the same shot
 * budget.
 */

const REPEATS = 12
const SHOT_STEPS = [100, 316, 1000, 3162, 10000, 100000]
const H_STEPS = [0.5, 0.2, 0.05, 0.01, 0.001]

export default function ParameterShift() {
  const [theta, setTheta] = useState(1.2)
  const [shotIndex, setShotIndex] = useState(2)
  const [hIndex, setHIndex] = useState(2)
  const [seed, setSeed] = useState(11)

  const shots = SHOT_STEPS[shotIndex]
  const h = H_STEPS[hIndex]
  const exact = gradient(theta)

  const trials = useMemo(() => {
    const rng = mulberry32(seed)
    return Array.from({ length: REPEATS }, () => noisyGradients(theta, shots, h, rng))
  }, [theta, shots, h, seed])

  const rms = (key) => Math.sqrt(
    trials.reduce((total, t) => total + (t[key] - exact) ** 2, 0) / trials.length,
  )
  const shiftError = rms('shift')
  const diffError = rms('diff')

  return (
    <div className="fig12-panel fig-vqe-shift">
      <label className="fig12-slider">
        <span>theta = <b>{theta.toFixed(2)}</b> rad, true slope <b>{exact.toFixed(4)}</b></span>
        <input
          type="range"
          min="0"
          max={(2 * Math.PI).toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${theta.toFixed(2)} radians, true slope ${exact.toFixed(4)}`}
        />
      </label>

      <table className="fig12-table fig-vqe-shift-table">
        <thead>
          <tr>
            <th>With no noise at all</th>
            <th>Slope</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Parameter shift, theta plus and minus a quarter turn</th>
            <td className="is-key">{parameterShift(theta).toFixed(6)}</td>
            <td className="is-key">{Math.abs(parameterShift(theta) - exact).toExponential(1)}</td>
          </tr>
          <tr>
            <th scope="row">Finite difference, h = {h}</th>
            <td>{finiteDifference(theta, h).toFixed(6)}</td>
            <td>{Math.abs(finiteDifference(theta, h) - exact).toExponential(1)}</td>
          </tr>
        </tbody>
      </table>

      <p className="fig12-label">
        The parameter shift is exact to the last digit. The finite difference is
        not, and shrinking h is the usual fix. Now add shots.
      </p>

      <label className="fig12-slider">
        <span>Shots per circuit = <b>{shots.toLocaleString('en-US')}</b></span>
        <input
          type="range"
          min="0"
          max={SHOT_STEPS.length - 1}
          value={shotIndex}
          onChange={(e) => setShotIndex(Number(e.target.value))}
          aria-valuetext={`${shots.toLocaleString('en-US')} shots per circuit`}
        />
      </label>

      <label className="fig12-slider">
        <span>Finite difference step h = <b>{h}</b></span>
        <input
          type="range"
          min="0"
          max={H_STEPS.length - 1}
          value={hIndex}
          onChange={(e) => setHIndex(Number(e.target.value))}
          aria-valuetext={`h ${h}`}
        />
      </label>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={() => setSeed((s) => s + 1)}>
          Repeat with new shots
        </button>
        <span className="fig12-label is-inline">
          {REPEATS} independent repeats, same budget for both estimators.
        </span>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Parameter shift, typical error</dt>
          <dd className="is-key">{shiftError.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Finite difference, typical error</dt>
          <dd className={diffError > shiftError ? 'is-bad' : ''}>{diffError.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>{(diffError / Math.max(shiftError, 1e-9)).toFixed(1)} times worse</dd>
        </div>
        <div>
          <dt>Circuits used by each</dt>
          <dd>two energies, so four circuits</dd>
        </div>
      </dl>
      <SettledReadout
        text={`Typical error: parameter shift ${shiftError.toFixed(4)}, finite difference ${diffError.toFixed(4)}, ${(diffError / Math.max(shiftError, 1e-9)).toFixed(1)} times worse.`}
      />

      <p className={`fig12-verdict${diffError > shiftError ? ' is-warn' : ' is-on'}`}>
        {diffError > shiftError
          ? `Shrinking h makes the formula more accurate and the estimate worse, because the noise on each energy is divided by ${(2 * h).toFixed(3)}. The parameter shift divides by 2 instead, and it is exact.`
          : 'At this h the two are comparable. Shrink h and watch the finite difference fall apart while the parameter shift does not move.'}
      </p>

      <p className="fig12-note">
        The rule holds for any gate whose generator has two eigenvalues, which
        covers Rx, Ry, Rz and the controlled rotations, so it covers almost
        every ansatz in use. The cost is two circuit evaluations per parameter
        per step, and that, rather than the gradient's quality, is what limits
        how many parameters an ansatz can afford.
      </p>
    </div>
  )
}
