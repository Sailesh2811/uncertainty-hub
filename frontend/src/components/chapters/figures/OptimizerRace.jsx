import { useMemo, useState } from 'react'
import { gradientDescent, patternSearch } from './vqaSurvey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — two families of classical optimizer, spending circuit evaluations
 * on the same surface.
 *
 * Nothing quantum runs here. The point of the figure is that the classical
 * half of a VQA is not free just because it runs on ordinary hardware: it
 * has to be fed cost values, each one costing at least one circuit
 * evaluation on a real device, and the two families spend that budget
 * differently. Gradient-based descent gets an exact direction from two
 * evaluations per parameter, using the parameter-shift rule the VQE
 * chapter's own figure already showed survives shot noise well. A
 * gradient-free pattern search, in the spirit of COBYLA or Nelder-Mead, has
 * no such rule available on a real cost landscape and instead compares
 * several noisy trial points against each other, which costs more
 * evaluations per step and gets actively worse as those trials get noisier.
 *
 * The start point, (2.4, -2.0), and the surface itself are fixed so every
 * run in the figure is racing on identical ground; only the shot count given
 * to the pattern search changes.
 */

const START = [2.4, -2.0]
const SHOT_STEPS = [0, 500, 100, 30, 10]
const THRESHOLD = 0.05
const STEPS = 40

const W = 340
const H = 150
const PAD_X = 34
const PAD_Y = 16
const X_MAX = 170
const LOG_TOP = 0.6
const LOG_BOTTOM = -3.2

const xPix = (evals) => PAD_X + (Math.min(evals, X_MAX) / X_MAX) * (W - 2 * PAD_X)
const yPix = (cost) => {
  const l = Math.log10(Math.max(cost, 10 ** LOG_BOTTOM))
  return PAD_Y + (1 - (l - LOG_BOTTOM) / (LOG_TOP - LOG_BOTTOM)) * (H - 2 * PAD_Y)
}

function evalsToThreshold(path, threshold) {
  const hit = path.find((p) => p.cost < threshold)
  return hit ? hit.evaluations : null
}

export default function OptimizerRace() {
  const [shotIndex, setShotIndex] = useState(1)
  const [seed, setSeed] = useState(9)
  const shots = SHOT_STEPS[shotIndex]

  const gd = useMemo(() => gradientDescent(START, { rate: 0.4, steps: STEPS }), [])
  const ps = useMemo(() => patternSearch(START, { shots, steps: STEPS, seed }), [shots, seed])

  const gdLine = gd.map((p) => `${xPix(p.evaluations).toFixed(1)},${yPix(p.cost).toFixed(1)}`).join(' ')
  const psLine = ps.map((p) => `${xPix(p.evaluations).toFixed(1)},${yPix(p.cost).toFixed(1)}`).join(' ')

  const gdEvals = evalsToThreshold(gd, THRESHOLD)
  const psEvals = evalsToThreshold(ps, THRESHOLD)

  return (
    <div className="fig12-panel fig-vqa-race">
      <label className="fig12-slider">
        <span>Shots behind each pattern-search trial = <b>{shots === 0 ? 'none (exact)' : shots.toLocaleString('en-US')}</b></span>
        <input
          type="range"
          min="0"
          max={SHOT_STEPS.length - 1}
          value={shotIndex}
          onChange={(e) => setShotIndex(Number(e.target.value))}
          aria-valuetext={shots === 0 ? 'No shots, exact' : `${shots.toLocaleString('en-US')} shots`}
        />
      </label>

      <svg className="fig-vqa-race-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cost against circuit evaluations spent, for gradient-based descent and a gradient-free pattern search">
        {[0, -1, -2, -3].map((decade) => (
          <g key={decade}>
            <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(10 ** decade)} x2={W - 8} y2={yPix(10 ** decade)} />
            <text className="fig12-axis-label" x={PAD_X - 5} y={yPix(10 ** decade) + 3} textAnchor="end">1e{decade}</text>
          </g>
        ))}

        <line className="fig-vqa-race-threshold" x1={PAD_X} y1={yPix(THRESHOLD)} x2={W - 8} y2={yPix(THRESHOLD)} />

        <polyline className="fig-vqa-race-line is-gradient" points={gdLine} />
        <polyline className="fig-vqa-race-line is-pattern" points={psLine} />

        <text className="fig12-axis-label" x={W - 8} y={H - 4} textAnchor="end">evaluations</text>
      </svg>

      <p className="fig12-label">
        Cost, on a logarithmic vertical axis, against circuit evaluations
        spent. Gradient-based descent in one color, pattern search in the
        other.
      </p>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={() => setSeed((s) => s + 1)}>
          Repeat pattern search with new noise
        </button>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Gradient descent, evaluations to cost &lt; 0.05</dt>
          <dd className="is-key">{gdEvals ?? 'not reached'}</dd>
        </div>
        <div>
          <dt>Pattern search, evaluations to cost &lt; 0.05</dt>
          <dd className={psEvals && gdEvals && psEvals > gdEvals * 1.6 ? 'is-bad' : ''}>{psEvals ?? 'not reached'}</dd>
        </div>
        <div>
          <dt>Evaluations spent per step</dt>
          <dd>4 (gradient), 5 (pattern)</dd>
        </div>
      </dl>
      <SettledReadout
        text={`Evaluations to cost below 0.05: gradient descent ${gdEvals ?? 'not reached'}, pattern search ${psEvals ?? 'not reached'}.`}
      />

      <p className={`fig12-verdict${shots > 0 && shots < 100 ? ' is-warn' : ' is-on'}`}>
        {shots === 0
          ? 'With no noise at all, pattern search still needs more evaluations than gradient descent to reach the same cost, because comparing five trial points carries no directional information the way an exact gradient does.'
          : shots >= 100
            ? 'At this many shots the noise on each trial is small enough that pattern search still finds its way down at close to its noiseless rate.'
            : 'At this few shots, the noise on a trial evaluation is large enough to occasionally rank a worse point as the best one, and the search can stall or wander before it recovers. Gradient descent, using an assumed-exact parameter-shift gradient, is unaffected by this slider entirely.'}
      </p>

      <p className="fig12-note">
        Gradient descent's line never moves as the slider changes, on
        purpose: it is not being run without noise by omission, it is
        standing in for a device using the parameter-shift rule, which the
        VQE chapter's own figure already measured as far more robust to shot
        noise than a naive finite difference. The comparison this figure
        makes is between search strategies, not between noisy and
        noise-free measurement.
      </p>
    </div>
  )
}
