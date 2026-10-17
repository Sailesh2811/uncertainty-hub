import { useMemo, useState } from 'react'
import { classicalWalkDistribution, classicalWalkStd } from './quantumWalks.js'

/**
 * Fig. — the classical baseline: a fair coin, walked many times.
 *
 * No quantum anything yet. This is the distribution the rest of the chapter
 * is measured against: a symmetric bell shape whose spread grows with the
 * square root of the step count, because each step's +/-1 displacement is an
 * independent random variable and variances of independent steps add.
 */

const W = 320
const H = 140
const PAD = 24

export default function QwClassicalSpread() {
  const [steps, setSteps] = useState(20)
  const dist = useMemo(() => classicalWalkDistribution(steps), [steps])
  const maxProb = Math.max(...dist.map((r) => r.prob))
  const barW = (W - 2 * PAD) / dist.length

  const xPix = (i) => PAD + i * barW
  const yPix = (p) => PAD + (1 - p / maxProb) * (H - 2 * PAD)

  const std = classicalWalkStd(steps)

  return (
    <div className="fig12-panel fig-qw-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The classical random walk's position distribution">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        {dist.map((row, i) => (
          row.prob > 1e-6 && (
            <rect
              key={row.pos}
              className="fig-qw-bar is-classical"
              x={xPix(i) + barW * 0.15}
              y={yPix(row.prob)}
              width={barW * 0.7}
              height={H - PAD - yPix(row.prob)}
            />
          )
        ))}
        <text className="fig12-axis-label" x={PAD} y={H - 6}>position -{steps}</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">position +{steps}</text>
      </svg>

      <label className="fig12-slider">
        <span>Steps taken = <b>{steps}</b></span>
        <input type="range" min="1" max="60" value={steps} onChange={(e) => setSteps(Number(e.target.value))} aria-valuetext={`${steps} steps, standard deviation ${std.toFixed(2)}`} />
      </label>

      <dl className="fig12-readout">
        <div><dt>Standard deviation</dt><dd className="is-key">{std.toFixed(2)}</dd></div>
        <div><dt>Formula</dt><dd>sqrt({steps}) = {std.toFixed(2)}</dd></div>
      </dl>

      <p className="fig12-note">
        Every step is an independent coin flip, left or right with equal
        chance. The distribution is exactly the symmetric binomial curve, and
        its spread grows with the square root of the step count: four times
        the steps buys only twice the spread.
      </p>
    </div>
  )
}
