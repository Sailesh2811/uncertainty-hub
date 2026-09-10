import { useEffect, useRef, useState } from 'react'
import { LANDMARKS } from './blochLandmarks.js'

/**
 * Fig. — the Bloch sphere, toured one landmark at a time.
 *
 * A sphere handed to a reader all at once is a decoration. Walked through — a
 * pole, the other pole, then a point on the equator, then a point a quarter
 * turn round it — it becomes a map they can place a state on, and the two
 * angles stop being arbitrary.
 *
 * The vector eases between landmarks rather than cutting, because the
 * continuity is the argument: every point in between is also a legal state,
 * which is the difference between this and a two-position switch.
 *
 * A hand-rolled sphere rather than components/BlochSphere.jsx: that one is a
 * draggable instrument with its own readouts and parses a state from text,
 * which is right for a lab and wrong for a figure that has to be driven from
 * the outside and stay quiet.
 */

/* Where the tour starts, used to seed both the ref the animation writes and
   the state React paints from — one literal so they cannot disagree. */
const INITIAL_POSE = { theta: LANDMARKS[0].theta, phi: LANDMARKS[0].phi }

const SIZE = 300
const C = SIZE / 2
const R = 104
const YAW = -0.62
const PITCH = -0.36

/** Bloch angles → screen, through a fixed three-quarter view. */
function project(thetaDeg, phiDeg) {
  const th = (thetaDeg * Math.PI) / 180
  const ph = (phiDeg * Math.PI) / 180
  const x = Math.sin(th) * Math.cos(ph)
  const y = Math.sin(th) * Math.sin(ph)
  const z = Math.cos(th)

  const x1 = x * Math.cos(YAW) + y * Math.sin(YAW)
  const y1 = -x * Math.sin(YAW) + y * Math.cos(YAW)
  const y2 = y1 * Math.cos(PITCH) - z * Math.sin(PITCH)
  const z2 = y1 * Math.sin(PITCH) + z * Math.cos(PITCH)

  return { sx: C + x1 * R, sy: C - z2 * R, depth: y2 }
}

/** Shortest way round: 350° → 10° should travel 20°, not 340°. */
function lerpAngle(a, b, k) {
  let d = ((b - a + 540) % 360) - 180
  return a + d * k
}

export default function BlochTour({ active = 0 }) {
  const target = LANDMARKS[Math.min(active, LANDMARKS.length - 1)]
  // The live pose lives in a ref and is mirrored into state for painting. The
  // ref is what the animation frame reads and writes, so it is only ever
  // touched inside the effect — reading it during render would be reading a
  // value React does not know changed.
  const poseRef = useRef(INITIAL_POSE)
  const [pose, setPose] = useState(INITIAL_POSE)

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      poseRef.current = { theta: target.theta, phi: target.phi }
      setPose(poseRef.current)
      return undefined
    }

    let frame = 0
    const step = () => {
      const p = poseRef.current
      // Exponential approach: fast where the gap is large, settling rather
      // than arriving, which reads as the vector being moved rather than
      // teleported.
      const theta = p.theta + (target.theta - p.theta) * 0.12
      const phi = lerpAngle(p.phi, target.phi, 0.12)
      const done = Math.abs(target.theta - theta) < 0.2
        && Math.abs(((target.phi - phi + 540) % 360) - 180) < 0.2

      if (done) {
        poseRef.current = { theta: target.theta, phi: target.phi }
        setPose(poseRef.current)
        return
      }
      poseRef.current = { theta, phi }
      setPose(poseRef.current)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target.theta, target.phi])

  // Read off the *drawn* pose, not the landmark being travelled to. Taking it
  // from the target meant that mid-transition the panel showed θ = 11° beside
  // P(0) = 0.50 — a pair of numbers that do not describe any state, in a figure
  // whose whole job is that θ and P(0) are locked together.
  const liveP0 = Math.cos((pose.theta * Math.PI) / 360) ** 2

  const tip = project(pose.theta, pose.phi)
  const north = project(0, 0)
  const south = project(180, 0)

  // The equator, drawn as two arcs so the half behind the sphere can be
  // dashed. Without that the sphere reads flat, and the whole point of the
  // figure is that it is not.
  const equator = []
  for (let i = 0; i <= 96; i += 1) {
    equator.push(project(90, (i / 96) * 360))
  }
  const front = equator.filter((p) => p.depth <= 0)
  const back = equator.filter((p) => p.depth > 0)
  const toPath = (pts) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' ')

  return (
    <div className="fig-bloch">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Bloch sphere with the state vector at theta ${Math.round(pose.theta)} degrees, phi ${Math.round(pose.phi)} degrees`}
      >
        <circle className="fig-bloch-globe" cx={C} cy={C} r={R} />
        <path className="fig-bloch-equator is-back" d={toPath(back)} />
        <line className="fig-bloch-axis" x1={north.sx} y1={north.sy} x2={south.sx} y2={south.sy} />
        <path className="fig-bloch-equator" d={toPath(front)} />

        <text className="fig-bloch-pole" x={north.sx} y={north.sy - 12}>|0⟩</text>
        <text className="fig-bloch-pole" x={south.sx} y={south.sy + 22}>|1⟩</text>

        {/* The vector, drawn over or under the equator depending on which side
            of the sphere its tip is on. */}
        <line
          className={`fig-bloch-vec${tip.depth > 0 ? ' is-behind' : ''}`}
          x1={C}
          y1={C}
          x2={tip.sx}
          y2={tip.sy}
        />
        <circle className="fig-bloch-tip" cx={tip.sx} cy={tip.sy} r="6" />
      </svg>

      <dl className="fig-bloch-readout">
        <div>
          <dt>State</dt>
          <dd className="is-ket">{target.ket}</dd>
        </div>
        <div>
          <dt>θ</dt>
          <dd>{Math.round(pose.theta)}°</dd>
        </div>
        <div>
          <dt>φ</dt>
          <dd>{Math.round((pose.phi + 360) % 360)}°</dd>
        </div>
        <div>
          <dt>P(0)</dt>
          <dd>{liveP0.toFixed(2)}</dd>
        </div>
      </dl>
    </div>
  )
}
