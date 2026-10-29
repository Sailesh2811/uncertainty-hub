import { useState } from 'react'
import { ylmSquared, jLength } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Chips } from './AjControls.jsx'
import { svgStyle } from './ajShared.js'

/**
 * Fig. - where an orbital state puts the particle, by direction.
 *
 * A polar plot of |Y(θ)|² in a plane through the z axis: the distance from
 * the centre in direction θ is proportional to the probability per solid
 * angle. It does not depend on φ, so the full shape is this curve spun
 * round z.
 */

const W = 220
const H = 200
const CX = 110
const CY = 100
const R = 80
const STATES = [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]]
const OPTIONS = STATES.map(([l, m]) => ({ value: `${l},${m}`, label: `l = ${l}, m = ${m}` }))

export default function AjHarmonics() {
  const [key, setKey] = useState('1,0')
  const [l, m] = key.split(',').map(Number)
  let peak = 0
  for (let i = 0; i <= 180; i += 1) peak = Math.max(peak, ylmSquared(l, m, (i * Math.PI) / 180))
  const pts = []
  for (let i = 0; i <= 360; i += 2) {
    const t = (i * Math.PI) / 180
    const r = (R * ylmSquared(l, m, t)) / peak
    pts.push(`${(CX + r * Math.sin(t)).toFixed(1)},${(CY - r * Math.cos(t)).toFixed(1)}`)
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Orbital state" options={OPTIONS} value={key} onChange={setKey} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`Angular probability for l = ${l}, m = ${m}.`}>
        <line x1={CX} y1="8" x2={CX} y2={H - 8} stroke="var(--border-strong)" />
        <line x1="8" y1={CY} x2={W - 8} y2={CY} stroke="var(--border)" />
        <text x={CX + 4} y="16" fontSize="10" fill="var(--text-muted)">z</text>
        <polygon points={pts.join(' ')} fill="var(--ch-accent)" fillOpacity="0.2" stroke="var(--ch-accent)" strokeWidth="1.5" />
      </svg>

      <p className="fig-dm-readout">
        <span>m values for this l: <b>{2 * l + 1}</b></span>
        <span>|L| = √(l(l + 1)): <b>{jLength(l).toFixed(3)} ħ</b></span>
        <span>Lz: <b>{m} ħ</b></span>
      </p>
      <SettledReadout text={`l ${l}, m ${m}.`} />
    </div>
  )
}
