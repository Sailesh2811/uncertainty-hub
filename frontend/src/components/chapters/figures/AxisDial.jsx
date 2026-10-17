import { useState } from 'react'
import { axisBasis, born } from './measureMath.js'
import { c } from './gateMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the measurement axis is a dial, and the answer is cos² of half the
 * angle between it and the state.
 *
 * Z and X get named, so a reader treats them as the two kinds of measurement
 * there are. They are two settings of one continuous dial, and seeing the dial
 * turn is what makes the earlier parts click: the reason |+⟩ is certain in X
 * and random in Z is not that X is special, it is that the angle between the
 * state and the axis happens to be 0 in one case and 90 degrees in the other.
 *
 * The formula on screen is the same cos² that chapter 1 used for the polarizer
 * chain, and that is deliberate. Malus's law for light and the Born rule for a
 * qubit are the same statement, and a reader who notices that has understood
 * something real rather than memorised two rules.
 *
 * Everything is drawn in the x-z plane rather than on a projected sphere. The
 * angles are the whole content here and a flat circle shows an angle honestly,
 * where a drawn sphere would foreshorten it.
 */

const SIZE = 230
const O = SIZE / 2
const R = 88

/* Where a state or axis at `theta` from the z axis sits on the circle. The
   Bloch angle is twice the angle in the state's own algebra, which is exactly
   why the formula below is cos² of half the angle between them. */
const point = (theta, r = R) => ({
  x: O + r * Math.sin(theta),
  y: O - r * Math.cos(theta),
})

const LANDMARKS = [
  { theta: 0, label: '|0⟩' },
  { theta: Math.PI / 2, label: '|+⟩' },
  { theta: Math.PI, label: '|1⟩' },
  { theta: (3 * Math.PI) / 2, label: '|−⟩' },
]

export default function AxisDial() {
  const [stateDeg, setStateDeg] = useState(90)
  const [axisDeg, setAxisDeg] = useState(0)

  const stateTheta = (stateDeg * Math.PI) / 180
  const axisTheta = (axisDeg * Math.PI) / 180

  // The state as a ket, from its Bloch angle in the x-z plane.
  const psi = [c(Math.cos(stateTheta / 2)), c(Math.sin(stateTheta / 2))]
  const basis = axisBasis(axisTheta)
  const pPlus = born(basis[0], psi)

  // The angle between the two, wrapped into 0..180: an axis has no direction,
  // so 200 degrees apart and 160 degrees apart are the same measurement.
  const raw = ((stateDeg - axisDeg) % 360 + 360) % 360
  const gap = raw > 180 ? 360 - raw : raw

  const sp = point(stateTheta)
  // The axis is drawn as a diameter just inside the ring rather than poking
  // out past it: at R + 14 its two end dots landed on the |0⟩ and |1⟩ labels.
  const ap = point(axisTheta, R - 2)
  const am = point(axisTheta + Math.PI, R - 2)

  const certain = pPlus > 0.999 || pPlus < 0.001

  return (
    <div className="fig4-panel fig-axis">
      <div className="fig-axis-body">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`State at ${stateDeg} degrees, axis at ${axisDeg} degrees, P equals ${pPlus.toFixed(2)}`}>
          <circle className="fig-axis-ring" cx={O} cy={O} r={R} />

          {LANDMARKS.map((m) => {
            const p = point(m.theta, R + 20)
            return (
              <text key={m.label} className="fig4-axis-label" x={p.x} y={p.y + 3} textAnchor="middle">
                {m.label}
              </text>
            )
          })}

          {/* The measurement axis, drawn right through the sphere: an axis has
              two ends and the two ends are the two answers. */}
          <line className="fig-axis-line" x1={am.x} y1={am.y} x2={ap.x} y2={ap.y} />
          <circle className="fig-axis-end" cx={ap.x} cy={ap.y} r="4" />
          <circle className="fig-axis-end is-minus" cx={am.x} cy={am.y} r="4" />

          <line className="fig-axis-state" x1={O} y1={O} x2={sp.x} y2={sp.y} />
          <circle className="fig-axis-tip" cx={sp.x} cy={sp.y} r="5" />
        </svg>

        <div className="fig-axis-read">
          <label className="fig4-slider">
            <span>The state, at <b>{stateDeg}°</b> from |0⟩</span>
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              value={stateDeg}
              onChange={(e) => setStateDeg(Number(e.target.value))}
              aria-valuetext={`State at ${stateDeg} degrees from 0`}
            />
          </label>

          <label className="fig4-slider">
            <span>The measurement axis, at <b>{axisDeg}°</b></span>
            <input
              type="range"
              min="0"
              max="180"
              step="1"
              value={axisDeg}
              onChange={(e) => setAxisDeg(Number(e.target.value))}
              aria-valuetext={`Axis at ${axisDeg} degrees`}
            />
          </label>

          <div className="fig4-chips">
            <button
              type="button"
              className={`fig4-chip${axisDeg === 0 ? ' is-active' : ''}`}
              onClick={() => setAxisDeg(0)}
            >
              Z axis
            </button>
            <button
              type="button"
              className={`fig4-chip${axisDeg === 90 ? ' is-active' : ''}`}
              onClick={() => setAxisDeg(90)}
            >
              X axis
            </button>
            <button
              type="button"
              className={`fig4-chip${axisDeg === 45 ? ' is-active' : ''}`}
              onClick={() => setAxisDeg(45)}
            >
              45° between them
            </button>
          </div>

          <dl className="fig4-readout">
            <div>
              <dt>Angle between them</dt>
              <dd>{gap}°</dd>
            </div>
            <div>
              <dt>cos² of half of it</dt>
              <dd className="is-key">{pPlus.toFixed(3)}</dd>
            </div>
          </dl>
          <SettledReadout text={`Angle between them ${gap} degrees, P plus ${pPlus.toFixed(2)}, P minus ${(1 - pPlus).toFixed(2)}`} />

          <div className="fig4-bars">
            {[pPlus, 1 - pPlus].map((p, i) => (
              <div className="fig4-bar-row" key={i}>
                <span className="fig4-bar-key">{i === 0 ? '+' : '−'}</span>
                <span className="fig4-bar-track">
                  <span className="fig4-bar-fill" style={{ width: `${p * 100}%` }} />
                </span>
                <span className="fig4-bar-val">{p.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className={`fig4-verdict${certain ? ' is-on' : ''}`}>
        {certain
          ? 'The state lies along the axis, so one answer has probability 1. Certainty is a statement about a state and an axis together, and moving either slider destroys it.'
          : gap === 90
            ? 'The state is at right angles to the axis. That is the even split, and it is where the word random belongs.'
            : 'Turn either slider. Only the angle between the arrow and the line matters, which is why the same state can be certain, random, or anything in between.'}
      </p>
    </div>
  )
}
