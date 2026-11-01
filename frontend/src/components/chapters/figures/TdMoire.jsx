import { useState } from 'react'
import { A_LAT, latticeVectors, moirePeriod, moireAtoms, bmAlpha, magicAngle } from '../../../lib/materials/twoD.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - A moiré from a small twist.
 *
 * Two triangular lattices of graphene cells, one turned by +θ/2 and the
 * other by −θ/2. Where the dots line up the pattern is bright; where they
 * fall between each other it is grey. The bright spots repeat every
 * L = a / (2 sin(θ/2)), far longer than a. The angles drawn are large
 * enough to see; the readout also gives the magic angle, which is too small
 * to draw.
 */

const ANGLES = [5, 7, 10]
const W = 240
const H = 200
const SC = 34 // px per nm

function layer(theta) {
  const { a1, a2 } = latticeVectors()
  const c = Math.cos(theta)
  const sn = Math.sin(theta)
  const out = []
  const R = Math.hypot(W, H) / (2 * SC) + 0.5
  const n = Math.ceil(R / (A_LAT * 0.86))
  for (let i = -n; i <= n; i += 1) {
    for (let j = -n; j <= n; j += 1) {
      const x = i * a1[0] + j * a2[0]
      const y = i * a1[1] + j * a2[1]
      const X = W / 2 + SC * (c * x - sn * y)
      const Y = H / 2 - SC * (sn * x + c * y)
      if (X > -2 && X < W + 2 && Y > -2 && Y < H + 2) out.push([X, Y])
    }
  }
  return out
}

export default function TdMoire() {
  const [deg, setDeg] = useState(5)
  const th = (deg * Math.PI) / 180
  const magic = magicAngle()
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Twist" options={ANGLES.map((a) => ({ value: a, label: `${a}°` }))} value={deg} onChange={setDeg} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Two graphene lattices twisted by ${deg} degrees, making a moiré pattern with period ${num(moirePeriod(deg), 2)} nanometres.`}>
        {layer(th / 2).map(([x, y], k) => <circle key={`a${k}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.5" fill="var(--ch-accent, var(--accent))" fillOpacity="0.75" />)}
        {layer(-th / 2).map(([x, y], k) => <circle key={`b${k}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.5" fill="var(--text-primary)" fillOpacity="0.55" />)}
        <line x1={W / 2} y1={H - 10} x2={W / 2 + SC * moirePeriod(deg)} y2={H - 10} stroke="var(--signal)" strokeWidth="2" />
        <text x={W / 2} y={H - 14} fontSize="8" fill="var(--text-primary)">L</text>
      </svg>
      <p className="fig-dm-readout">
        <span>At {deg}°: L = <b>{num(moirePeriod(deg), 2)} nm</b>, {whole(moireAtoms(deg))} atoms a cell, α = <b>{num(bmAlpha(deg), 3)}</b></span>
        <span>At {num(magic, 2)}°: L = <b>{num(moirePeriod(magic), 1)} nm</b>, about {whole(Math.round(moireAtoms(magic) / 100) * 100)} atoms, α = 0.586</span>
      </p>
    </div>
  )
}
