import { useId, useRef, useState } from 'react'
import { MIRROR_ANGLE, amplitudes, normalize, probZero } from '../../../lib/qpathQubit'
import { useAngleTween } from './useTween'

// The qubit drawn as an arrow on a half circle (see lib/qpathQubit.js for the
// maths). Right is |0>, up is |1>. Optional layers, each switched on by the
// step that introduces it:
//   shadows  the arrow's projection on each axis (the amplitudes)
//   squares  a square on each shadow, whose area is that answer's chance
//   mirror   the dashed line a gate reflects the arrow in: `true` is the
//            H mirror; { angle, label } draws any other (X at 45, Z at 0)
//   ghost    a faint arrow at the angle the arrow was before a gate moved it
//   odds     a bar under the figure with the two chances in per cent
//
// Draggable when `onChange` is given: pointer, touch and keyboard (it is a
// slider to assistive tech, valued in degrees).

const O = { x: 118, y: 150 }
const R = 112
const RAD = Math.PI / 180

function tipOf(phi, r = R) {
  return { x: O.x + r * Math.cos(phi * RAD), y: O.y - r * Math.sin(phi * RAD) }
}

const MIN = -89
const MAX = 90
// Angles a learner aims for snap when the pointer is within this many degrees.
const SNAPS = [-45, 0, 45, 90, 60, 30, -30, -60]

function snapAngle(phi) {
  for (const s of SNAPS) if (Math.abs(phi - s) <= 2) return s
  return Math.round(phi)
}

export function OddsBar({ angle }) {
  const p0 = probZero(angle)
  const pct0 = Math.round(p0 * 100)
  return (
    <div className="qpc-odds" aria-label={`Chance of 0: ${pct0} per cent. Chance of 1: ${100 - pct0} per cent.`}>
      <div className="qpc-odds-bar" aria-hidden="true">
        <span className="qpc-odds-zero" style={{ flexGrow: p0 }} />
        <span className="qpc-odds-one" style={{ flexGrow: 1 - p0 }} />
      </div>
      <div className="qpc-odds-labels" aria-hidden="true">
        <span><b className="qpc-key-zero">0</b> {pct0}%</span>
        <span>{100 - pct0}% <b className="qpc-key-one">1</b></span>
      </div>
    </div>
  )
}

export default function QubitDial({
  angle,
  onChange,
  shadows = false,
  squares = false,
  mirror = false,
  ghost = null,
  odds = false,
  marks = [],
  label = 'Qubit arrow',
  instant = false,
  dim = false,
}) {
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const shown = useAngleTween(angle, { instant: instant || dragging })
  const tip = tipOf(shown)
  const { a, b } = amplitudes(shown)
  const draggable = typeof onChange === 'function'

  function angleFromEvent(e) {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!ctm) return angle
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    let phi = Math.atan2(O.y - pt.y, pt.x - O.x) / RAD
    phi = Math.max(MIN, Math.min(MAX, phi))
    return snapAngle(phi)
  }

  function onPointerDown(e) {
    if (!draggable) return
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    onChange(angleFromEvent(e))
  }
  function onPointerMove(e) {
    if (!draggable || !dragging) return
    onChange(angleFromEvent(e))
  }
  function onPointerUp() {
    setDragging(false)
  }
  function onKeyDown(e) {
    if (!draggable) return
    const big = e.shiftKey ? 15 : 1
    let next = null
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = angle + big
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = angle - big
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = 90
    if (next === null) return
    e.preventDefault()
    onChange(Math.max(MIN, Math.min(MAX, next)))
  }

  const zeroEnd = { x: O.x + R * a, y: O.y }
  const oneEnd = { x: O.x, y: O.y - R * b }
  const sq0 = Math.abs(a) * R
  const sq1 = Math.abs(b) * R
  const mirrorSpec = mirror === true ? { angle: MIRROR_ANGLE, label: 'H mirror' } : mirror || null
  const mirrorA = mirrorSpec ? tipOf(mirrorSpec.angle, R + 14) : null
  const mirrorB = mirrorSpec ? tipOf(mirrorSpec.angle + 180, R * 0.5) : null
  // A mirror along the |0> axis would put its label on top of the axis label,
  // so that one is written under the axis, left of the origin, where nothing
  // else is drawn.
  const mirrorLabel = mirrorSpec
    ? mirrorSpec.angle === 0
      ? { x: mirrorB.x, y: O.y + 18 }
      : { x: mirrorA.x - 6, y: mirrorA.y - 8 }
    : null
  const ghostTip = ghost === null || ghost === undefined ? null : tipOf(ghost, R - 4)
  const p0 = Math.round(probZero(angle) * 100)

  const sliderProps = draggable
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': label,
        'aria-valuemin': MIN,
        'aria-valuemax': MAX,
        'aria-valuenow': Math.round(normalize(angle)),
        'aria-valuetext': `${Math.round(angle)} degrees: ${p0}% chance of 0, ${100 - p0}% chance of 1`,
        onKeyDown,
      }
    : { role: 'img', 'aria-label': `${label}, pointing at ${Math.round(angle)} degrees` }

  return (
    <div className={`qpc-dial${draggable ? ' is-draggable' : ''}${dim ? ' is-dim' : ''}`}>
      <svg
        ref={svgRef}
        viewBox="0 0 270 300"
        className="qpc-dial-svg"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        {...sliderProps}
      >
        <defs>
          <marker id={`qpc-head-${uid}`} viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="qpc-arrowhead" />
          </marker>
        </defs>

        {/* The half circle every real qubit state lives on. */}
        <path
          d={`M ${O.x} ${O.y + R} A ${R} ${R} 0 0 0 ${O.x} ${O.y - R}`}
          className="qpc-track"
        />

        {squares && (
          <g className="qpc-squares">
            <rect className="qpc-square-zero" x={O.x} y={b >= 0 ? O.y : O.y - sq0} width={sq0} height={sq0} />
            <rect className="qpc-square-one" x={O.x - sq1} y={b >= 0 ? O.y - sq1 : O.y} width={sq1} height={sq1} />
          </g>
        )}

        {/* Axes */}
        <line className="qpc-axis" x1={O.x} y1={O.y} x2={O.x + R + 16} y2={O.y} />
        <line className="qpc-axis" x1={O.x} y1={O.y} x2={O.x} y2={O.y - R - 16} />
        <text className="qpc-axis-label" x={O.x + R + 20} y={O.y + 5}>|0⟩</text>
        <text className="qpc-axis-label" x={O.x - 12} y={O.y - R - 22}>|1⟩</text>

        {mirrorSpec && (
          <g className="qpc-mirror">
            <line x1={mirrorB.x} y1={mirrorB.y} x2={mirrorA.x} y2={mirrorA.y} />
            <text x={mirrorLabel.x} y={mirrorLabel.y}>{mirrorSpec.label}</text>
          </g>
        )}

        {ghostTip && (
          <line className="qpc-ghost" x1={O.x} y1={O.y} x2={ghostTip.x} y2={ghostTip.y} />
        )}

        {marks.map((m) => {
          const p = tipOf(m.angle, R + 2)
          return <circle key={m.angle} className="qpc-mark" cx={p.x} cy={p.y} r="5" />
        })}

        {shadows && (
          <g className="qpc-shadows">
            <line className="qpc-drop" x1={tip.x} y1={tip.y} x2={tip.x} y2={O.y} />
            <line className="qpc-drop" x1={tip.x} y1={tip.y} x2={O.x} y2={tip.y} />
            <line className="qpc-shadow-zero" x1={O.x} y1={O.y} x2={zeroEnd.x} y2={zeroEnd.y} />
            <line className="qpc-shadow-one" x1={O.x} y1={O.y} x2={oneEnd.x} y2={oneEnd.y} />
          </g>
        )}

        <line
          className="qpc-arrow"
          x1={O.x}
          y1={O.y}
          x2={tip.x}
          y2={tip.y}
          markerEnd={`url(#qpc-head-${uid})`}
        />
        <circle className="qpc-origin" cx={O.x} cy={O.y} r="4" />
        {draggable && <circle className="qpc-handle" cx={tip.x} cy={tip.y} r="13" />}
      </svg>
      {odds && <OddsBar angle={angle} />}
    </div>
  )
}
