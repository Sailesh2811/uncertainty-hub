import { useEffect, useMemo, useRef, useState } from 'react'
import { GROUND, GROUND_ANGLE, descend, energy, gradient } from './vqe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the landscape, and the walk down it.
 *
 * This is the picture people mean when they say VQE "optimises a circuit", and
 * it repays being watched rather than described. The curve is the energy of
 * every trial state the ansatz can prepare, laid out by the angle that
 * prepares it. The optimiser sees one point of it at a time. It never sees the
 * curve.
 *
 * That last sentence is the reason the figure has two modes. Dragging shows
 * the reader the landscape from above, which is a view no optimiser has.
 * Pressing Descend shows what the optimiser actually does: stand somewhere,
 * measure the slope, take a step downhill, repeat. The trail is drawn behind
 * it so the shrinking step size is visible, because that is what convergence
 * looks like and it is not obvious from the word.
 *
 * The energy comes from lib/quantum/vqe.js, which is the module the lab at the
 * foot of the chapter runs, so the curve here and the curve there are the same
 * curve.
 */

const W = 360
const H = 170
const PAD = 28
const T_MAX = 2 * Math.PI
const E_TOP = 1.3
const E_BOTTOM = -1.35

const xPix = (t) => PAD + (((t % T_MAX) + T_MAX) % T_MAX) / T_MAX * (W - 2 * PAD)
const yPix = (e) => PAD + (1 - (e - E_BOTTOM) / (E_TOP - E_BOTTOM)) * (H - 2 * PAD)

export default function EnergyLandscape() {
  const [theta, setTheta] = useState(0.6)
  const [trail, setTrail] = useState([])
  const [running, setRunning] = useState(false)
  const timer = useRef(null)

  const curve = useMemo(() => Array.from({ length: 181 }, (_, i) => {
    const t = (i / 180) * T_MAX
    return `${xPix(t).toFixed(1)},${yPix(energy(t)).toFixed(1)}`
  }).join(' '), [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const walk = () => {
    clearTimeout(timer.current)
    const path = descend(theta, { rate: 0.4, steps: 26 })
    setRunning(true)
    setTrail([])
    let i = 0
    const tick = () => {
      const point = path[i]
      setTrail((old) => [...old, point])
      setTheta(point.theta)
      i += 1
      if (i < path.length) {
        timer.current = setTimeout(tick, 90)
      } else {
        setRunning(false)
      }
    }
    tick()
  }

  const here = energy(theta)
  const slope = gradient(theta)
  const gap = here - GROUND

  return (
    <div className="fig12-panel fig-vqe-landscape">
      <svg className="fig-vqe-landscape-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The energy of the ansatz against its angle, with the descent trail on it">
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} />
        <line className="fig-vqe-ground" x1={PAD} y1={yPix(GROUND)} x2={W - PAD} y2={yPix(GROUND)} />
        <text className="fig12-axis-label" x={W - PAD} y={yPix(GROUND) + 12} textAnchor="end">
          ground {GROUND.toFixed(3)}
        </text>

        <polyline className="fig-vqe-curve" points={curve} />

        {trail.map((point) => (
          <circle
            key={point.step}
            className="fig-vqe-trail"
            cx={xPix(point.theta)}
            cy={yPix(point.energy)}
            r="2.6"
          />
        ))}

        {/* the tangent the optimiser actually measures, drawn at the point */}
        <line
          className="fig-vqe-tangent"
          x1={xPix(theta) - 26}
          y1={yPix(here - slope * (26 / (W - 2 * PAD)) * T_MAX)}
          x2={xPix(theta) + 26}
          y2={yPix(here + slope * (26 / (W - 2 * PAD)) * T_MAX)}
        />
        <circle className="fig-vqe-energy-dot" cx={xPix(theta)} cy={yPix(here)} r="5.5" />

        <text className="fig12-axis-label" x={PAD} y={H - 6}>theta = 0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">theta = 2 pi</text>
      </svg>

      <label className="fig12-slider">
        <span>theta = <b>{theta.toFixed(3)}</b> rad</span>
        <input
          type="range"
          min="0"
          max={T_MAX.toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => { clearTimeout(timer.current); setRunning(false); setTrail([]); setTheta(Number(e.target.value)) }}
          aria-valuetext={`theta ${theta.toFixed(3)} radians`}
        />
      </label>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={walk} disabled={running}>
          {running ? 'Descending' : 'Descend from here'}
        </button>
        <button
          type="button"
          className="fig12-btn"
          onClick={() => { clearTimeout(timer.current); setRunning(false); setTrail([]); setTheta(0.6) }}
        >
          Reset
        </button>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Energy here</dt>
          <dd className="is-key">{here.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Slope here</dt>
          <dd>{slope.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Above the ground energy by</dt>
          <dd className={gap < 1e-3 ? 'is-key' : ''}>{gap.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Steps taken</dt>
          <dd>{trail.length ? trail.length - 1 : 0}</dd>
        </div>
      </dl>
      <SettledReadout text={`Energy ${here.toFixed(4)}, slope ${slope.toFixed(4)}, above the ground energy by ${gap.toFixed(4)}`} />

      <p className={`fig12-verdict${gap < 1e-3 ? ' is-on' : ''}`}>
        {gap < 1e-3
          ? `The walk has stopped at theta = ${GROUND_ANGLE.toFixed(3)}, where the slope is zero and the energy is the ground energy. The steps got shorter on their own, because the step is proportional to the slope.`
          : 'The short line through the marker is the slope, and it is the only thing about the landscape the optimiser can measure. Everything else on this chart is invisible to it.'}
      </p>

      <p className="fig12-note">
        One parameter gives one curve, which can be drawn. A real ansatz has
        hundreds, and the same picture is a surface in hundreds of dimensions
        that nobody can draw or scan. The optimiser still does exactly what it
        does here: read a slope where it stands, and step downhill.
      </p>
    </div>
  )
}
