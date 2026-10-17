import { useMemo, useState } from 'react'
import { RING6, RING6_DEPTH_CURVE, sampleSequence, maxCut } from './qaoa.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — what the run actually hands back.
 *
 * QAOA does not return a number. It returns samples, and the number in part 6
 * was an average over what those samples would report. This figure draws the
 * samples themselves, at the p = 1 angles from that same figure, whose
 * expected cut is only 75% of the true best. The running maximum is what a
 * user actually keeps: not the average of many tries, but the best single
 * bitstring seen, checked classically against the graph in an instant.
 *
 * Every draw comes from `sampleSequence`, which samples the exact circuit
 * output distribution with a seeded generator, so the trail redraws
 * identically and the shot count is the only thing the slider changes.
 */

const W = 260
const H = 130
const PAD = 26
const SEED = 9

export default function QaoaSampling() {
  const [shots, setShots] = useState(20)
  const best = maxCut(RING6)

  const trail = useMemo(
    () => sampleSequence(RING6, RING6_DEPTH_CURVE[0].gammas, RING6_DEPTH_CURVE[0].betas, 40, SEED),
    [],
  )
  const shown = trail.slice(0, shots)
  const firstHit = shown.find((row) => row.best === best)

  const xPix = (s) => PAD + ((s - 1) / 39) * (W - 2 * PAD)
  const yPix = (v) => PAD + (1 - v / best) * (H - 2 * PAD)
  const line = shown.map((row) => `${xPix(row.shot).toFixed(1)},${yPix(row.best).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-qaoa-sampling">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The best cut value seen so far, against the number of samples drawn">
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(best)} x2={W - PAD} y2={yPix(best)} />
        <text className="fig12-axis-label" x={W - PAD} y={yPix(best) - 4} textAnchor="end">max cut = {best}</text>
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(RING6_DEPTH_CURVE[0].value)} x2={W - PAD} y2={yPix(RING6_DEPTH_CURVE[0].value)} />
        <text className="fig12-axis-label" x={PAD} y={yPix(RING6_DEPTH_CURVE[0].value) + 12}>expected cut</text>

        <polyline className="fig-qaoa-depth-line" points={line} />
        {shown.map((row) => (
          <circle
            key={row.shot}
            className={`fig-qaoa-depth-dot${row.best === best ? ' is-hit' : ''}`}
            cx={xPix(row.shot)}
            cy={yPix(row.best)}
            r="2.6"
          />
        ))}
      </svg>

      <label className="fig12-slider">
        <span>Samples drawn = <b>{shots}</b></span>
        <input type="range" min="1" max="40" value={shots} onChange={(e) => setShots(Number(e.target.value))} aria-valuetext={`${shots} samples`} />
      </label>

      <dl className="fig12-readout">
        <div><dt>Best cut seen so far</dt><dd className="is-key">{shown[shown.length - 1].best} of {best}</dd></div>
        <div><dt>First sample to reach the optimum</dt><dd>{firstHit ? `shot ${firstHit.shot}` : 'not yet'}</dd></div>
        <div><dt>Latest bitstring drawn</dt><dd>{shown[shown.length - 1].label}</dd></div>
      </dl>
      <SettledReadout
        text={`After ${shots} samples, best cut seen ${shown[shown.length - 1].best} of ${best}. Optimum first reached ${firstHit ? `at shot ${firstHit.shot}` : 'not yet'}.`}
      />

      <p className="fig12-verdict is-on">
        The expected cut at these angles is only 4.5 of 6, yet the true
        optimum shows up within a handful of shots and every shot after that
        can only keep or beat it. A distribution that is far from perfect on
        average can still be a good place to fish from.
      </p>
    </div>
  )
}
