import { useId, useRef, useState } from 'react'
import { NAMED, angles, point as pointAt, probAlong, unit } from '../../../lib/qpathBloch'

// The qubit drawn as a point on a globe (the Bloch sphere; the maths is in
// lib/qpathBloch.js). The north pole is |0>, the south pole |1>, the front
// |+>. The view is from a little in front, a little to the right and a
// little above, so the north pole, the front and the east are all on the
// near side. Far-side lines are dashed. Layers, each switched on by the step
// that introduces it:
//   labels    which of the six named points to mark ('north', 'front', ...)
//   height    the point's height above the equator, dropped onto the pole axis
//   latitude  the dashed ring of every point at the same height
//   axis      a line through the globe along [x, y, z], with its + end named
//   ghost     a faint point where the point was before a gate moved it
//   path      an arc of points to draw (the trail of a turn)
//   target    a ring to land on
// Draggable when `onChange` is given: the pointer picks the near-side point
// under it, and the keyboard is a slider in lean (up and down) and dial
// (left and right).

const O = { x: 150, y: 150 }
const R = 116
const RAD = Math.PI / 180
const YAW = -32 * RAD
const ELEV = 22 * RAD
const CY = Math.cos(YAW)
const SY = Math.sin(YAW)
const CE = Math.cos(ELEV)
const SE = Math.sin(ELEV)

function project([x, y, z]) {
  const x1 = x * CY - y * SY
  const y1 = x * SY + y * CY
  const up = z * CE - x1 * SE
  const depth = x1 * CE + z * SE
  return { x: O.x + R * y1, y: O.y - R * up, near: depth >= -1e-9 }
}

function unproject(sx, sy) {
  let y1 = (sx - O.x) / R
  let up = (O.y - sy) / R
  const r2 = y1 * y1 + up * up
  if (r2 > 1) {
    const r = Math.sqrt(r2)
    y1 /= r
    up /= r
  }
  const depth = Math.sqrt(Math.max(0, 1 - y1 * y1 - up * up))
  const x1 = depth * CE - up * SE
  const z = up * CE + depth * SE
  const x = x1 * CY + y1 * SY
  const y = -x1 * SY + y1 * CY
  return unit([x, y, z])
}

/** A closed or open run of points as two path strings: the near part and the far part. */
function split(points, closed = false) {
  const list = closed ? [...points, points[0]] : points
  const near = []
  const far = []
  let prev = null
  for (const p of list) {
    const q = project(p)
    if (prev) {
      const into = q.near ? near : far
      into.push(`M ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} L ${q.x.toFixed(1)} ${q.y.toFixed(1)}`)
    }
    prev = q
  }
  return { near: near.join(' '), far: far.join(' ') }
}

const SAMPLES = Array.from({ length: 73 }, (_, i) => i * 5 * RAD)
const EQUATOR = SAMPLES.map((t) => [Math.cos(t), Math.sin(t), 0])
const FRONT_MERIDIAN = SAMPLES.map((t) => [Math.sin(t), 0, Math.cos(t)])
const SIDE_MERIDIAN = SAMPLES.map((t) => [0, Math.sin(t), Math.cos(t)])

function Ring({ points, className, closed = true }) {
  const d = split(points, closed)
  return (
    <g className={className}>
      <path className="qpg-far" d={d.far} />
      <path className="qpg-near" d={d.near} />
    </g>
  )
}

/** The odds for one question, as the chapter 1 bar with the ends named. */
export function GlobeOdds({ point, axis = [0, 0, 1], plus = '0', minus = '1', label = '' }) {
  const p = probAlong(point, axis)
  const pct = Math.round(p * 100)
  return (
    <div className="qpc-odds" aria-label={`${label ? `${label}: ` : ''}chance of ${plus}: ${pct} per cent. Chance of ${minus}: ${100 - pct} per cent.`}>
      <div className="qpc-odds-bar" aria-hidden="true">
        <span className="qpc-odds-zero" style={{ flexGrow: p }} />
        <span className="qpc-odds-one" style={{ flexGrow: 1 - p }} />
      </div>
      <div className="qpc-odds-labels" aria-hidden="true">
        <span><b className="qpc-key-zero">{plus}</b> {pct}%</span>
        <span>{100 - pct}% <b className="qpc-key-one">{minus}</b></span>
      </div>
    </div>
  )
}

export default function Globe({
  point,
  onChange,
  labels = ['north', 'south'],
  height = false,
  latitude = false,
  axis = null,
  axisLabel = null,
  ghost = null,
  path = null,
  target = null,
  label = 'The qubit on the globe',
  dim = false,
  compact = false,
}) {
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const draggable = typeof onChange === 'function'
  const { lean, dial } = angles(unit(point))
  const tip = project(point)
  const p0 = Math.round(probAlong(point, [0, 0, 1]) * 100)
  // A point shorter than 1 has forgotten (unit 5): it is drawn inside the
  // sphere, and the description says how far out it still is.
  const reach = Math.hypot(point[0], point[1], point[2])
  const reachNote = reach < 0.98 ? `, ${Math.round(reach * 100)} per cent of the way out` : ''

  function fromEvent(e) {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!ctm) return point
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return unproject(pt.x, pt.y)
  }
  function onPointerDown(e) {
    if (!draggable) return
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    onChange(fromEvent(e))
  }
  function onPointerMove(e) {
    if (!draggable || !dragging) return
    onChange(fromEvent(e))
  }
  function onPointerUp() {
    setDragging(false)
  }
  function onKeyDown(e) {
    if (!draggable) return
    const big = e.shiftKey ? 15 : 5
    let nextLean = Math.round(lean)
    let nextDial = Math.round(dial)
    if (e.key === 'ArrowDown') nextLean += big
    else if (e.key === 'ArrowUp') nextLean -= big
    else if (e.key === 'ArrowRight') nextDial += big
    else if (e.key === 'ArrowLeft') nextDial -= big
    else if (e.key === 'Home') nextLean = 0
    else if (e.key === 'End') nextLean = 180
    else return
    e.preventDefault()
    nextLean = Math.max(0, Math.min(180, nextLean))
    onChange(pointAt(nextLean, ((nextDial % 360) + 360) % 360))
  }

  const sliderProps = draggable
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 180,
        'aria-valuenow': Math.round(lean),
        'aria-valuetext': `lean ${Math.round(lean)} degrees from the north pole, dial ${Math.round(dial)} degrees${reachNote}: ${p0}% chance of 0, ${100 - p0}% chance of 1`,
        onKeyDown,
      }
    : { role: 'img', 'aria-label': `${label}: lean ${Math.round(lean)} degrees, dial ${Math.round(dial)} degrees${reachNote}` }

  const north = project([0, 0, 1])
  const south = project([0, 0, -1])
  const foot = project([0, 0, point[2]])
  const ringR = Math.hypot(point[0], point[1])
  const ring = SAMPLES.map((t) => [ringR * Math.cos(t), ringR * Math.sin(t), point[2]])
  const axisUnit = axis ? unit(axis) : null
  const axisEnds = axisUnit ? [project(axisUnit.map((x) => -x)), project(axisUnit)] : null
  const ghostTip = ghost ? project(ghost) : null
  const targetTip = target ? project(target) : null
  const marks = NAMED.filter((n) => labels.includes(n.key))

  return (
    <div className={`qpc-globe${draggable ? ' is-draggable' : ''}${dim ? ' is-dim' : ''}${compact ? ' is-compact' : ''}`}>
      <svg
        ref={svgRef}
        viewBox="0 0 300 300"
        className="qpc-globe-svg"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        {...sliderProps}
      >
        <defs>
          <radialGradient id={`qpg-shade-${uid}`} cx="38%" cy="32%" r="75%">
            <stop offset="0" className="qpg-shade-hi" />
            <stop offset="1" className="qpg-shade-lo" />
          </radialGradient>
        </defs>

        <circle className="qpg-disc" cx={O.x} cy={O.y} r={R} fill={`url(#qpg-shade-${uid})`} />

        {/* The far side first, so everything near is drawn over it. */}
        <Ring points={EQUATOR} className="qpg-equator" />
        <Ring points={FRONT_MERIDIAN} className="qpg-meridian" />
        <Ring points={SIDE_MERIDIAN} className="qpg-meridian is-side" />
        <line className="qpg-pole-axis" x1={south.x} y1={south.y} x2={north.x} y2={north.y} />

        {latitude && ringR > 0.02 && <Ring points={ring} className="qpg-latitude" />}

        {axisEnds && (
          <g className="qpg-axis">
            <line x1={axisEnds[0].x} y1={axisEnds[0].y} x2={axisEnds[1].x} y2={axisEnds[1].y} />
            <circle cx={axisEnds[1].x} cy={axisEnds[1].y} r="5" className={axisEnds[1].near ? '' : 'is-far'} />
            <circle cx={axisEnds[0].x} cy={axisEnds[0].y} r="5" className={`is-minus${axisEnds[0].near ? '' : ' is-far'}`} />
            {axisLabel && (
              <text x={axisEnds[1].x + 9} y={axisEnds[1].y - 9}>{axisLabel}</text>
            )}
          </g>
        )}

        {path && path.length > 1 && <Ring points={path} className="qpg-path" closed={false} />}

        <circle className="qpg-outline" cx={O.x} cy={O.y} r={R} />

        {marks.map((n) => {
          const q = project(n.point)
          const dx = q.x - O.x
          const dy = q.y - O.y
          const len = Math.hypot(dx, dy) || 1
          const lx = q.x + (dx / len) * 20
          const ly = q.y + (dy / len) * 20 + 5
          return (
            <g key={n.key} className={`qpg-named${q.near ? '' : ' is-far'}`}>
              <circle cx={q.x} cy={q.y} r="3.5" />
              <text x={lx} y={ly} textAnchor="middle">{n.glyph}</text>
            </g>
          )
        })}

        {height && (
          <g className="qpg-height">
            <line className="qpc-drop" x1={tip.x} y1={tip.y} x2={foot.x} y2={foot.y} />
            <circle cx={foot.x} cy={foot.y} r="3" />
          </g>
        )}

        {ghostTip && (
          <g className="qpg-ghost">
            <line x1={O.x} y1={O.y} x2={ghostTip.x} y2={ghostTip.y} />
            <circle cx={ghostTip.x} cy={ghostTip.y} r="6" />
          </g>
        )}

        {targetTip && <circle className={`qpg-target${targetTip.near ? '' : ' is-far'}`} cx={targetTip.x} cy={targetTip.y} r="11" />}

        <g className={`qpg-point${tip.near ? '' : ' is-far'}`}>
          <line className="qpg-stem" x1={O.x} y1={O.y} x2={tip.x} y2={tip.y} />
          <circle className="qpg-dot" cx={tip.x} cy={tip.y} r="7" />
          {draggable && <circle className="qpc-handle" cx={tip.x} cy={tip.y} r="14" />}
        </g>
      </svg>
    </div>
  )
}

/** Two sliders for the point, for when a figure needs an exact lean or dial. */
export function GlobeSliders({
  point,
  onChange,
  lean: showLean = true,
  dial: showDial = true,
  step = 5,
  leanLabel = 'How far south from the top',
  dialLabel = 'Dial, round from the front',
}) {
  const uid = useId().replace(/:/g, '')
  const { lean, dial } = angles(point)
  // At a pole the point has no dial, so the slider keeps the last one set:
  // a reader who turns the dial first and then leans away from the pole
  // lands where they aimed, not on the front meridian.
  const [held, setHeld] = useState(Math.round(dial))
  const atPole = Math.hypot(point[0], point[1]) < 1e-6
  const l = Math.round(lean)
  const d = atPole ? held : Math.round(dial)
  const change = (nextLean, nextDial) => {
    setHeld(nextDial)
    onChange(pointAt(nextLean, nextDial))
  }
  return (
    <div className="qpc-sliders">
      {showLean && (
        <div className="qpc-range">
          <label htmlFor={`qpg-lean-${uid}`}>{leanLabel}: <output>{l} degrees</output></label>
          <input
            id={`qpg-lean-${uid}`}
            type="range"
            min={0}
            max={180}
            step={step}
            value={l}
            onChange={(e) => change(Number(e.target.value), d)}
          />
        </div>
      )}
      {showDial && (
        <div className="qpc-range">
          <label htmlFor={`qpg-dial-${uid}`}>{dialLabel}: <output>{d} degrees</output></label>
          <input
            id={`qpg-dial-${uid}`}
            type="range"
            min={0}
            max={360}
            step={step}
            value={d}
            onChange={(e) => change(l, Number(e.target.value) % 360)}
          />
        </div>
      )}
    </div>
  )
}
