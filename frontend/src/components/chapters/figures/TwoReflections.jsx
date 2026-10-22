import { useState } from 'react'
import { angleOf, bestIterations } from './grover.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the whole algorithm as two mirrors in a plane.
 *
 * The amplitude picture explains each step and explains nothing about the
 * count. Why root N, why there is a best number of iterations, and why going
 * past it is harmful are all invisible while you are looking at N bars.
 *
 * They become obvious in the plane. Only two directions ever matter: the
 * marked item, and the even spread over everything else. The state never
 * leaves that plane, the oracle is a reflection in the horizontal axis, the
 * diffusion is a reflection in the starting vector, and two reflections make a
 * rotation. So the state turns by the same angle every iteration, and that
 * angle is fixed by N.
 *
 * The figure is a stepper over half iterations rather than a static diagram,
 * because the claim being made is about composition: the reader has to see the
 * vector drop below the axis and then be thrown past where it started. Both
 * mirrors are drawn all the time so it is clear which line each half step is
 * reflecting in.
 */

// The drawing box. The viewBox has headroom above the vertical axis because
// the axis label sits on top of it, and a label at y = 0 is clipped rather
// than drawn.
const CX = 36
const CY = 150
const R = 115

export default function TwoReflections() {
  const [n, setN] = useState(4)
  const [half, setHalf] = useState(0)

  const theta = angleOf(n, 1)
  const best = bestIterations(n, 1)

  // Half step 0 is the starting state. After that, odd is post-oracle and even
  // is post-diffusion, which is exactly the alternation the amplitude figures
  // step through.
  const iteration = Math.ceil(half / 2)
  const isOracle = half % 2 === 1
  const angle = isOracle ? -(2 * iteration - 1) * theta : (2 * iteration + 1) * theta

  const point = (a, r = R) => [CX + r * Math.cos(a), CY - r * Math.sin(a)]
  const [sx, sy] = point(theta)
  const [px, py] = point(angle)
  const success = Math.sin(angle) ** 2

  const stage = isOracle ? 'Oracle' : iteration === 0 ? 'Start' : 'Diffusion'

  return (
    <div className="fig12-panel fig-grv-plane">
      <label className="fig12-slider">
        <span>
          Candidates N = <b>{2 ** n}</b>, so the turn per iteration is{' '}
          <b>{((2 * theta * 180) / Math.PI).toFixed(1)}</b> degrees
        </span>
        <input
          type="range"
          min="2"
          max="7"
          value={n}
          onChange={(e) => { setN(Number(e.target.value)); setHalf(0) }}
          aria-valuetext={`N ${2 ** n} candidates, ${((2 * theta * 180) / Math.PI).toFixed(1)} degrees per iteration`}
        />
      </label>

      <svg viewBox="0 -14 300 196" className="fig-grv-plane-svg" role="img" aria-label="The state as a vector in the plane of the marked item and everything else">
        <line x1={CX} y1={CY} x2={CX + R + 20} y2={CY} className="fig12-axis" />
        <line x1={CX} y1={CY} x2={CX} y2={CY - R - 20} className="fig12-axis" />
        <text x={CX + R + 24} y={CY + 4} className="fig12-axis-label">|s′⟩ everything else</text>
        <text x={CX - 8} y={CY - R - 24} className="fig12-axis-label">|w⟩ the marked item</text>

        {/* The two mirrors, always drawn. */}
        <line x1={CX} y1={CY} x2={sx} y2={sy} className="fig-grv-mirror-line" />
        <line x1={CX} y1={CY} x2={CX + R + 20} y2={CY} className="fig-grv-mirror-line is-oracle" />

        {/* Where it was before this half step, kept faint for the comparison. */}
        {half > 0 && (
          <line
            x1={CX}
            y1={CY}
            x2={point(isOracle ? (2 * iteration - 1) * theta : -(2 * iteration - 1) * theta)[0]}
            y2={point(isOracle ? (2 * iteration - 1) * theta : -(2 * iteration - 1) * theta)[1]}
            className="fig-grv-ghost"
          />
        )}

        <line x1={CX} y1={CY} x2={px} y2={py} className="fig-grv-state" />
        <circle cx={px} cy={py} r="4" className="fig-grv-state-dot" />
        <path
          d={`M ${CX + 34} ${CY} A 34 34 0 ${Math.abs(angle) > Math.PI ? 1 : 0} ${angle < 0 ? 1 : 0} ${point(angle, 34)[0]} ${point(angle, 34)[1]}`}
          className="fig-grv-arc"
        />
      </svg>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={() => setHalf(0)} disabled={half === 0}>
          Reset
        </button>
        <button
          type="button"
          className="fig12-btn"
          onClick={() => setHalf((h) => Math.max(0, h - 1))}
          disabled={half === 0}
        >
          Back
        </button>
        <button
          type="button"
          className="fig12-btn"
          onClick={() => setHalf((h) => Math.min(2 * (best + 2), h + 1))}
        >
          Next half step
        </button>
        <span className="fig12-label is-inline">
          {stage}
          {iteration > 0 ? `, iteration ${iteration}` : ''}
        </span>
      </div>
      <SettledReadout text={`${stage}${iteration > 0 ? `, iteration ${iteration}` : ''}: angle ${((angle * 180) / Math.PI).toFixed(1)} degrees, chance of hitting the answer ${(success * 100).toFixed(1)} percent.`} />

      <dl className="fig12-readout">
        <div>
          <dt>Angle from the axis</dt>
          <dd className="is-key">{((angle * 180) / Math.PI).toFixed(1)} degrees</dd>
        </div>
        <div>
          <dt>Chance of hitting the answer</dt>
          <dd>{(success * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Iterations done</dt>
          <dd>{isOracle ? iteration - 1 : iteration}</dd>
        </div>
        <div>
          <dt>Best count for this N</dt>
          <dd>{best}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${!isOracle && iteration === best ? ' is-on' : ''}`}>
        {isOracle
          ? 'The oracle reflected the vector in the horizontal axis. Its height above that axis is the amplitude of the answer, and flipping the sign of that height is all the oracle ever does.'
          : iteration === 0
            ? 'The starting superposition sits at a small angle above the axis, and that angle is asin of 1 over root N. Small N means a big angle, which is why small searches finish fast.'
            : iteration === best
              ? 'This is as close to the vertical axis as whole iterations get. Take one more and the vector goes past it and starts coming back down.'
              : 'The diffusion reflected it in the starting vector, and the two reflections together turned it by twice the starting angle. That happens every iteration, by the same amount.'}
      </p>

      <p className="fig12-note">
        Two reflections in lines that meet at an angle make a rotation by twice
        that angle. Grover is that rotation, applied until the vector points as
        near the marked item as it can.
      </p>
    </div>
  )
}
