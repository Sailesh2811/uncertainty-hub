import { useState } from 'react'
import { twoOrders, deg } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Slider } from './AjControls.jsx'
import { project, signed, svgStyle } from './ajShared.js'

/**
 * Fig. - two rotations in two orders.
 *
 * The arrow starts on the z axis. One path turns it by the angle a about x,
 * then by a about y; the other path does y first, then x. At 90° the two end
 * points are a quarter turn apart. As a shrinks the gap closes, which is why
 * small rotations nearly commute and the commutator is the leftover.
 */

const W = 240
const H = 200
const CX = 120
const CY = 104
const R = 70

const fmt = (v) => `(${v.map((x) => signed(x)).join(', ')})`

export default function AjRotations() {
  const [a, setA] = useState(90)
  const r = twoOrders(deg(a))
  const z = project([0, 0, 1], CX, CY, R)
  const p1 = project(r.xThenY, CX, CY, R)
  const p2 = project(r.yThenX, CX, CY, R)
  const axes = [
    { v: [1.25, 0, 0], t: 'x' },
    { v: [0, 1.25, 0], t: 'y' },
    { v: [0, 0, 1.25], t: 'z' },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="angle a" value={a} min={0} max={90} step={5} onChange={setA} aria="Rotation angle a" shown={`${a}°`} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Rotating the z axis by ${a} degrees about x then y ends at ${fmt(r.xThenY)}; y then x ends at ${fmt(r.yThenX)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border)" />
        <ellipse cx={CX} cy={CY} rx={R} ry={R * 0.3} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        {axes.map(({ v, t }) => {
          const [x, y] = project(v, CX, CY, R)
          return (
            <g key={t}>
              <line x1={CX} y1={CY} x2={x} y2={y} stroke="var(--border-strong)" />
              <text x={x + 4} y={y + 4} fontSize="10" fill="var(--text-muted)">{t}</text>
            </g>
          )
        })}
        <circle cx={z[0]} cy={z[1]} r="4" fill="var(--text-primary)" />
        <text x={z[0] + 6} y={z[1] - 4} fontSize="9" fill="var(--text-secondary)">start</text>
        <line x1={CX} y1={CY} x2={p1[0]} y2={p1[1]} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={p1[0]} cy={p1[1]} r="5" fill="var(--ch-accent)" />
        <line x1={CX} y1={CY} x2={p2[0]} y2={p2[1]} stroke="var(--signal)" strokeWidth="2" strokeDasharray="4 2" />
        <circle cx={p2[0]} cy={p2[1]} r="5" fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>x then y: <b>{fmt(r.xThenY)}</b></span>
        <span>y then x: <b>{fmt(r.yThenX)}</b></span>
        <span>Gap: <b>{r.gap.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Angle ${a} degrees: the two orders end ${r.gap.toFixed(3)} apart.`} />
    </div>
  )
}
