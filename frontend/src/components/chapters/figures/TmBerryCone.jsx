import { useState } from 'react'
import { solidAngle, berryDeg, berryDiscreteDeg } from '../../../lib/materials/topology.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The phase a spin remembers.
 *
 * A field direction sweeps a cone of half-angle θ around the vertical; the
 * spin follows it. The sphere is drawn side on, the loop as an ellipse, and
 * the N field directions the discrete formula uses as dots. The readout is
 * the solid angle, the exact Berry phase −Ω/2 and the product-of-overlaps
 * value for N points.
 */

const THETAS = [30, 60, 90, 120]
const NS = [3, 8, 32]
const W = 220
const H = 200
const R = 70
const CX = 110
const CY = 100

export default function TmBerryCone() {
  const [th, setTh] = useState(60)
  const [N, setN] = useState(8)
  const t = (th * Math.PI) / 180
  const rx = R * Math.sin(t)
  const ry = rx * 0.32
  const yc = CY - R * Math.cos(t)
  const dots = Array.from({ length: N }, (_, j) => {
    const p = (2 * Math.PI * j) / N
    return [CX + rx * Math.cos(p), yc + ry * Math.sin(p)]
  })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cone angle" options={THETAS.map((v) => ({ value: v, label: `θ = ${v}°` }))} value={th} onChange={setTh} />
        <Chips label="Points on the loop" options={NS.map((v) => ({ value: v, label: `N = ${v}` }))} value={N} onChange={setN} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(15)} role="img" aria-label={`A field loop at cone angle ${th} degrees; Berry phase ${num(berryDeg(t), 1)} degrees.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border-strong)" />
        <ellipse cx={CX} cy={CY} rx={R} ry={R * 0.32} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={CX} y1={CY + R + 6} x2={CX} y2={CY - R - 8} stroke="var(--border)" />
        <line x1={CX} y1={CY} x2={dots[0][0]} y2={dots[0][1]} stroke="var(--text-secondary)" />
        <ellipse cx={CX} cy={yc} rx={rx} ry={ry} fill="var(--ch-accent, var(--accent))" fillOpacity="0.12" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.5" />
        {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill="var(--text-primary)" />)}
        <text x={CX + 4} y={CY - R - 10} fontSize="9" fill="var(--text-secondary)">z</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Solid angle Ω = <b>{num(solidAngle(t) / Math.PI, 3)}π</b></span>
        <span>Exact phase −Ω/2: <b>{num(berryDeg(t), 1)}°</b></span>
        <span>Product of {N} overlaps: <b>{num(berryDiscreteDeg(t, N), 1)}°</b></span>
      </p>
    </div>
  )
}
