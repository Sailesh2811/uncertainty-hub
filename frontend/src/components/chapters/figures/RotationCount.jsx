import { useState } from 'react'
import { angleOf, bestIterations, successAfter, optimalIterations, classicalAverage } from './grover.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the success curve, which is where the square root is visible.
 *
 * The count is the part of Grover most often quoted and least often explained.
 * "About root N iterations" is usually asserted, and a reader who has followed
 * the geometry can derive it in one line instead: the state starts at theta and
 * has to reach a right angle, each iteration adds 2 theta, so the count is
 * about (pi/4)/theta, and theta is about 1 over root N for large N.
 *
 * Plotting sin squared of (2k+1) theta against k makes all of that one picture.
 * The curve rises, peaks, and comes back down, and the peak moves right as N
 * grows. The reader can read the best count off the curve and check it against
 * the formula printed beside it.
 *
 * The classical average is on the same readout on purpose. A curve that peaks
 * at 25 for N = 1024 means nothing until it is next to 512.
 */

const W = 320
const H = 130
const PAD = 26

export default function RotationCount() {
  const [n, setN] = useState(6)
  const [k, setK] = useState(6)

  const N = 2 ** n
  const theta = angleOf(n, 1)
  const best = bestIterations(n, 1)
  const maxK = Math.max(4, Math.ceil(best * 2.6))
  const shownK = Math.min(k, maxK)

  const x = (i) => PAD + (i / maxK) * (W - PAD - 10)
  const y = (p) => H - PAD - p * (H - PAD - 12)

  const path = Array.from({ length: maxK * 8 + 1 }, (_, i) => {
    const kk = (i / 8)
    return `${i === 0 ? 'M' : 'L'} ${x(kk)} ${y(Math.sin((2 * kk + 1) * theta) ** 2)}`
  }).join(' ')

  return (
    <div className="fig12-panel fig-grv-curve">
      <label className="fig12-slider">
        <span>Candidates N = <b>{N.toLocaleString('en-US')}</b></span>
        <input
          type="range"
          min="2"
          max="12"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setK(bestIterations(next, 1))
          }}
          aria-valuetext={`N ${N.toLocaleString('en-US')} candidates`}
        />
      </label>

      <label className="fig12-slider">
        <span>Iterations k = <b>{shownK}</b></span>
        <input
          type="range"
          min="0"
          max={maxK}
          value={shownK}
          onChange={(e) => setK(Number(e.target.value))}
          aria-valuetext={`k ${shownK} ${shownK === 1 ? 'iteration' : 'iterations'}`}
        />
      </label>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-grv-curve-svg" role="img" aria-label="Success probability against the number of iterations">
        <line x1={PAD} y1={y(0)} x2={W - 8} y2={y(0)} className="fig12-axis" />
        <line x1={PAD} y1={y(0)} x2={PAD} y2={y(1) - 4} className="fig12-axis" />
        <line x1={PAD} y1={y(1)} x2={W - 8} y2={y(1)} className="fig12-axis is-faint" />
        <text x={PAD - 6} y={y(1) + 3} className="fig12-axis-label" textAnchor="end">1</text>
        <text x={PAD - 6} y={y(0) + 3} className="fig12-axis-label" textAnchor="end">0</text>
        <text x={W - 8} y={y(0) + 13} className="fig12-axis-label" textAnchor="end">k</text>

        <line x1={x(best)} y1={y(0)} x2={x(best)} y2={y(1)} className="fig-grv-best-line" />
        <path d={path} className="fig-grv-curve-path" />
        <circle cx={x(shownK)} cy={y(successAfter(n, shownK, 1))} r="4" className="fig-grv-state-dot" />
      </svg>
      <p className="fig12-label">
        The dashed line is k = <b>{best}</b>, the best whole number of iterations.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Chance at this k</dt>
          <dd className="is-key">{(successAfter(n, shownK, 1) * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Best k, from the formula</dt>
          <dd>{best}, and (pi/4) root N is {((Math.PI / 4) * Math.sqrt(N)).toFixed(1)}</dd>
        </div>
        <div>
          <dt>Chance at the best k</dt>
          <dd>{(successAfter(n, best, 1) * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Classical average</dt>
          <dd>{Math.round(classicalAverage(N)).toLocaleString('en-US')} queries</dd>
        </div>
      </dl>
      <SettledReadout text={`Chance of success at k ${shownK}: ${(successAfter(n, shownK, 1) * 100).toFixed(1)} percent. Best k is ${best}.`} />

      <p className={`fig12-verdict${shownK === best ? ' is-on' : shownK > best ? ' is-warn' : ''}`}>
        {shownK === best && 'This is the top of the curve. One more iteration would cost a query and lower the chance of success.'}
        {shownK < best && `Still climbing. Each iteration turns the state by the same ${((2 * theta * 180) / Math.PI).toFixed(1)} degrees, so the curve rises smoothly until it reaches the top.`}
        {shownK > best && 'Past the peak. The rotation carried on turning, the state went beyond the marked item, and the chance of success is falling again.'}
      </p>

      <p className="fig12-note">
        The peak is where (2k + 1) theta reaches a right angle, so k is about
        (pi/4) divided by theta. For large N, theta is close to 1 over root N,
        which turns that into the number everyone quotes: about (pi/4) root N.
        Compare it with the classical average as you raise N. The gap widens,
        and it widens like a square root and not faster.
      </p>

      <p className="fig12-note">
        Note that the two counting rules agree here. The lesson lab uses the
        familiar floor of (pi/4) root N, which for this N gives{' '}
        <b>{optimalIterations(n)}</b>.
      </p>
    </div>
  )
}
