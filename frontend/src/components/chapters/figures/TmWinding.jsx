import { useState } from 'react'
import { limacon, windingNumber, WINDING_POINTS } from '../../../lib/materials/topology.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - Counting turns.
 *
 * The limaçon r = 1 + 2 cos t, a closed curve with an inner loop. Pick a
 * point; the readout is how many times the curve goes round it, found by
 * adding up the small angle steps seen from the point. Stretching the curve
 * changes the count only if the curve is pulled across the point.
 */

const CURVE = limacon(240)
const W = 240
const H = 180
const S = 40
const X0 = 70
const Y0 = 90
const sx = (x) => X0 + S * x
const sy = (y) => Y0 - S * y
const D = `${CURVE.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join('')}Z`

export default function TmWinding() {
  const [key, setKey] = useState('inner')
  const pt = WINDING_POINTS.find((w) => w.key === key)
  const n = windingNumber(CURVE, pt.p)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Point" options={WINDING_POINTS.map((w) => ({ value: w.key, label: w.label }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img" aria-label={`The curve winds ${n} times around the chosen point.`}>
        <path d={D} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <line x1={sx(pt.p[0])} y1={sy(pt.p[1])} x2={sx(CURVE[30][0])} y2={sy(CURVE[30][1])} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <circle cx={sx(pt.p[0])} cy={sy(pt.p[1])} r="4" fill="var(--text-primary)" />
        <text x={sx(pt.p[0]) + 6} y={sy(pt.p[1]) - 6} fontSize="9" fill="var(--text-secondary)">P</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Turns of the curve around P: <b>{n}</b></span>
      </p>
    </div>
  )
}
