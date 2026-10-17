import { useMemo, useState } from 'react'
import { GROUND, GROUND_ANGLE, energy, energyError, sampleRuns, shotsForError } from './vqe.js'

/**
 * Fig. — the energy is an estimate, and the estimate costs shots.
 *
 * Every expectation value in this chapter has been printed to four decimal
 * places as if a device could hand it over. It cannot. A Pauli measurement
 * returns +1 or -1, and the expectation value is the average of many of them,
 * so what comes back is a sample mean with an error bar on it.
 *
 * The size of that error bar is the practical wall of VQE, and it is a square
 * root: ten times the accuracy costs a hundred times the shots. This figure
 * shows it directly. Twenty independent estimates are drawn as a scatter,
 * the exact value as a line, and the predicted one-sigma band around it. Drag
 * the shot count and watch the cloud tighten, slowly.
 *
 * The number underneath is the one to leave with. Chemical accuracy, the
 * precision at which a computed energy predicts whether a reaction happens, is
 * 1.6 millihartree, and reaching it on this two-term toy needs about two
 * hundred thousand shots per energy. A real molecule multiplies that by its
 * term count and then by every step of the optimisation.
 */

const W = 340
const H = 130
const PAD_X = 30
const PAD_Y = 16
const RUNS = 20
const CHEMICAL = 0.0016

const SHOT_STEPS = [10, 32, 100, 316, 1000, 3162, 10000, 100000, 1000000]

export default function ShotBudget() {
  const [index, setIndex] = useState(3)
  const [seed, setSeed] = useState(7)

  const shots = SHOT_STEPS[index]
  const exact = energy(GROUND_ANGLE)
  const sigma = energyError(GROUND_ANGLE, shots)
  const runs = useMemo(() => sampleRuns(GROUND_ANGLE, shots, RUNS, seed), [shots, seed])

  const span = Math.max(0.05, 3.2 * energyError(GROUND_ANGLE, SHOT_STEPS[0]))
  const yPix = (e) => PAD_Y + (1 - (e - (exact - span)) / (2 * span)) * (H - 2 * PAD_Y)
  const xPix = (i) => PAD_X + (i / (RUNS - 1)) * (W - 2 * PAD_X)

  const worst = Math.max(...runs.map((r) => Math.abs(r - exact)))
  const below = runs.filter((r) => r < GROUND).length

  return (
    <div className="fig12-panel fig-vqe-shots">
      <label className="fig12-slider">
        <span>Shots per term = <b>{shots.toLocaleString('en-US')}</b></span>
        <input
          type="range"
          min="0"
          max={SHOT_STEPS.length - 1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
          aria-valuetext={`${shots.toLocaleString('en-US')} shots per term`}
        />
      </label>

      <svg className="fig-vqe-shots-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Twenty independent energy estimates around the exact value">
        <rect
          className="fig-vqe-band"
          x={PAD_X}
          y={yPix(exact + sigma)}
          width={W - 2 * PAD_X}
          height={Math.max(1, yPix(exact - sigma) - yPix(exact + sigma))}
        />
        <line className="fig-vqe-ground" x1={PAD_X} y1={yPix(exact)} x2={W - PAD_X} y2={yPix(exact)} />
        <text className="fig12-axis-label" x={W - PAD_X} y={yPix(exact) - 5} textAnchor="end">
          exact {exact.toFixed(4)}
        </text>
        {runs.map((value, i) => (
          <circle
            key={i}
            className={`fig-vqe-shot${Math.abs(value - exact) > sigma ? ' is-out' : ''}`}
            cx={xPix(i)}
            cy={Math.max(4, Math.min(H - 4, yPix(value)))}
            r="3.2"
          />
        ))}
      </svg>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={() => setSeed((s) => s + 1)}>
          Run {RUNS} more
        </button>
        <span className="fig12-label is-inline">
          The shaded band is one standard error either side of the exact value.
        </span>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Standard error</dt>
          <dd className="is-key">{sigma.toFixed(5)}</dd>
        </div>
        <div>
          <dt>Worst of these {RUNS}</dt>
          <dd>off by {worst.toFixed(5)}</dd>
        </div>
        <div>
          <dt>Estimates below the true ground</dt>
          <dd className={below ? 'is-bad' : ''}>{below} of {RUNS}</dd>
        </div>
        <div>
          <dt>Shots for chemical accuracy</dt>
          <dd className="is-key">{shotsForError(GROUND_ANGLE, CHEMICAL).toLocaleString('en-US')}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${sigma <= CHEMICAL ? ' is-on' : ' is-warn'}`}>
        {sigma <= CHEMICAL
          ? 'At this shot count the error is inside chemical accuracy, which is 0.0016. Notice how far the slider had to travel to get here.'
          : `At this shot count the error is ${(sigma / CHEMICAL).toFixed(0)} times larger than chemical accuracy. To divide the error by ten, multiply the shots by a hundred.`}
      </p>

      <p className="fig12-note">
        Some estimates land below the true ground energy, and that is not a
        violation of anything. The quantity being estimated is an upper bound.
        The estimate of it is a random number that happens to scatter either
        side, which is one more reason an unusually low reported energy is a
        thing to check rather than to celebrate.
      </p>
    </div>
  )
}
