import { useState } from 'react'
import { rx, ry, rz, apply, bloch, probs, ket, name, KET0, KETP } from './gateMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — every gate is a turn of the sphere, and the named gates are the turns
 * at round angles.
 *
 * The chapter has spent four parts on gates as grids of numbers, which is the
 * only honest way to start, because that is what a gate is when you compute
 * with one. The cost is that X, Z and H arrive as three unrelated tables. This
 * figure pays that back: pick an axis, drag an angle, and the named gates are
 * simply the settings you land on. X is half a turn about x. S is a quarter
 * turn about z. T is an eighth.
 *
 * The angle is the reader's to drag rather than a set of preset buttons,
 * because the point is the continuum. A classical gate has a finite menu; a
 * qubit gate has a dial, and 37 degrees is as legal as 180.
 */

const SIZE = 260
const CX = SIZE / 2
const R = 92
const YAW = -0.62
const PITCH = -0.36

/** Bloch coordinates to screen, through the same fixed view chapter 1 uses. */
function project(x, y, z) {
  const x1 = x * Math.cos(YAW) + y * Math.sin(YAW)
  const y1 = -x * Math.sin(YAW) + y * Math.cos(YAW)
  const y2 = y1 * Math.cos(PITCH) - z * Math.sin(PITCH)
  const z2 = y1 * Math.sin(PITCH) + z * Math.cos(PITCH)
  return { sx: CX + x1 * R, sy: CX - z2 * R, depth: y2 }
}

const AXES = [
  { id: 'x', label: 'x axis', build: rx, dir: [1, 0, 0], named: { 180: 'X' } },
  { id: 'y', label: 'y axis', build: ry, dir: [0, 1, 0], named: { 180: 'Y' } },
  { id: 'z', label: 'z axis', build: rz, dir: [0, 0, 1], named: { 180: 'Z', 90: 'S', 45: 'T' } },
]

const STARTS = [
  { id: '0', label: '|0⟩', psi: KET0 },
  { id: 'p', label: '|+⟩', psi: KETP },
]

/** The equator of the sphere, split into the half in front and the half behind. */
function ring(mapPoint) {
  const pts = []
  for (let i = 0; i <= 96; i += 1) pts.push(mapPoint((i / 96) * 2 * Math.PI))
  const path = (list) =>
    list.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' ')
  return { front: path(pts.filter((p) => p.depth <= 0)), back: path(pts.filter((p) => p.depth > 0)) }
}

export default function RotationAxes() {
  const [axisId, setAxisId] = useState('z')
  const [angle, setAngle] = useState(90)
  const [startId, setStartId] = useState('p')

  const axis = AXES.find((a) => a.id === axisId)
  const start = STARTS.find((s) => s.id === startId)
  const psi = apply(axis.build((angle * Math.PI) / 180), start.psi)

  const v = bloch(psi)
  const v0 = bloch(start.psi)
  const tip = project(v.x, v.y, v.z)
  const from = project(v0.x, v0.y, v0.z)
  const pole = project(...axis.dir.map((d) => d * 1.25))
  const poleNeg = project(...axis.dir.map((d) => -d * 1.25))

  const equator = ring((t) => project(Math.cos(t), Math.sin(t), 0))
  const [p0, p1] = probs(psi)
  const alias = name(psi)
  const gateName = axis.named[angle]

  return (
    <div className="fig-ra">
      <div className="fig-ra-stage">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Bloch sphere, rotated ${angle} degrees about the ${axis.label}`}
        >
          <circle className="fig-ra-globe" cx={CX} cy={CX} r={R} />
          <path className="fig-ra-equator is-back" d={equator.back} />
          <path className="fig-ra-equator" d={equator.front} />

          {/* The axis being turned about, drawn right through the sphere. */}
          <line className="fig-ra-axis" x1={poleNeg.sx} y1={poleNeg.sy} x2={pole.sx} y2={pole.sy} />
          <text className="fig-ra-axis-label" x={pole.sx} y={pole.sy}>{axis.id}</text>

          {/* Where the state was, kept on screen so the turn has a from. */}
          <line className="fig-ra-ghost" x1={CX} y1={CX} x2={from.sx} y2={from.sy} />
          <circle className="fig-ra-ghost-tip" cx={from.sx} cy={from.sy} r="4" />

          <line
            className={`fig-ra-vec${tip.depth > 0 ? ' is-behind' : ''}`}
            x1={CX}
            y1={CX}
            x2={tip.sx}
            y2={tip.sy}
          />
          <circle className="fig-ra-tip" cx={tip.sx} cy={tip.sy} r="6" />
        </svg>
      </div>

      <div className="fig-ra-panel">
        <div className="fig-ra-axes" role="group" aria-label="Rotation axis">
          {AXES.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`fig-ra-axis-pick${a.id === axisId ? ' is-active' : ''}`}
              aria-pressed={a.id === axisId}
              onClick={() => setAxisId(a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>

        <label className="fig-ra-slider">
          <span>
            Turn by <b>{angle}°</b>
            {gateName && <em>, which is the {gateName} gate</em>}
          </span>
          <input
            type="range"
            min="0"
            max="360"
            step="1"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            aria-label="Rotation angle in degrees"
            aria-valuetext={`${angle} degrees about the ${axis.label}${gateName ? `, the ${gateName} gate` : ''}`}
          />
        </label>

        <div className="fig-ra-starts">
          <span className="fig-ra-starts-label">Starting from</span>
          {STARTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`fig-ra-start${s.id === startId ? ' is-active' : ''}`}
              aria-pressed={s.id === startId}
              onClick={() => setStartId(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <dl className="fig-ra-readout">
          <div>
            <dt>State</dt>
            <dd className="is-ket">{alias ?? ket(psi)}</dd>
          </div>
          <div>
            <dt>P(0)</dt>
            <dd>{p0.toFixed(2)}</dd>
          </div>
          <div>
            <dt>P(1)</dt>
            <dd>{p1.toFixed(2)}</dd>
          </div>
        </dl>
        <SettledReadout text={`State ${alias ?? ket(psi)}, P(0) ${p0.toFixed(2)}, P(1) ${p1.toFixed(2)}`} />

        <p className="fig-ra-note">
          Turning about z never moves the probabilities, whatever the angle,
          because it slides the state along a line of constant height. To
          change what a measurement returns, the axis needs some x or some y in
          it. That is why H, whose axis sits between x and z, moves them.
        </p>
      </div>
    </div>
  )
}
