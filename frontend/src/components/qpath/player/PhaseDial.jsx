import { useRef, useState } from 'react'

// The hidden angle drawn as a dial (chapter 6): a hand that points in the
// direction the |1> shadow carries. Plus is 0 (pointing right), minus is a
// half turn (pointing left), and every direction in between is a state unit
// 1 could not draw. Draggable when `onChange` is given, with the keyboard a
// slider in degrees. The dial moves no measurement odds, which is the point
// of the step that introduces it, so it draws no odds of its own.

const O = { x: 110, y: 110 }
const R = 84
const RAD = Math.PI / 180

function at(deg, r = R) {
  return { x: O.x + r * Math.cos(deg * RAD), y: O.y - r * Math.sin(deg * RAD) }
}

function snap(deg) {
  const d = ((Math.round(deg) % 360) + 360) % 360
  const near = Math.round(d / 15) * 15
  return Math.abs(d - near) <= 3 ? near % 360 : d
}

export default function PhaseDial({ angle, onChange, label = 'The hidden dial', marks = [], ghost = null, dim = false }) {
  const svgRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const draggable = typeof onChange === 'function'
  const tip = at(angle)
  const ghostTip = ghost === null || ghost === undefined ? null : at(ghost, R - 6)

  function fromEvent(e) {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!ctm) return angle
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return snap(Math.atan2(O.y - pt.y, pt.x - O.x) / RAD)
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
    const big = e.shiftKey ? 45 : 5
    let next = null
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = angle + big
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = angle - big
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = 180
    if (next === null) return
    e.preventDefault()
    onChange(((next % 360) + 360) % 360)
  }

  const sliderProps = draggable
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 359,
        'aria-valuenow': Math.round(angle) % 360,
        'aria-valuetext': `${Math.round(angle) % 360} degrees round the dial`,
        onKeyDown,
      }
    : { role: 'img', 'aria-label': `${label}, at ${Math.round(angle) % 360} degrees` }

  return (
    <div className={`qpc-phase${draggable ? ' is-draggable' : ''}${dim ? ' is-dim' : ''}`}>
      <svg
        ref={svgRef}
        viewBox="0 0 220 220"
        className="qpc-phase-svg"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        {...sliderProps}
      >
        <circle className="qpc-phase-ring" cx={O.x} cy={O.y} r={R} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => {
          const a = at(d, R - 6)
          const b = at(d, R + (d % 90 === 0 ? 6 : 2))
          return <line key={d} className="qpc-phase-tick" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        })}
        <text className="qpc-phase-label" x={at(0, R + 20).x} y={at(0, R + 20).y + 5} textAnchor="middle">+</text>
        <text className="qpc-phase-label" x={at(180, R + 20).x} y={at(180, R + 20).y + 5} textAnchor="middle">−</text>
        {marks.map((m) => {
          const p = at(m, R)
          return <circle key={m} className="qpc-mark" cx={p.x} cy={p.y} r="5" />
        })}
        {ghostTip && <line className="qpc-ghost" x1={O.x} y1={O.y} x2={ghostTip.x} y2={ghostTip.y} />}
        <line className="qpc-phase-hand" x1={O.x} y1={O.y} x2={tip.x} y2={tip.y} />
        <circle className="qpc-origin" cx={O.x} cy={O.y} r="4" />
        {draggable && <circle className="qpc-handle" cx={tip.x} cy={tip.y} r="13" />}
      </svg>
    </div>
  )
}
