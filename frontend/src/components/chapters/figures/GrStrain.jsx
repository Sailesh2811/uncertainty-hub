import { useState } from 'react'
import { ingaas, ingaasCritical, mismatch, LATTICE, criticalThickness } from '../../../lib/materials/growth.js'
import { svgStyle, logScale, lin } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'
import { sig3 } from './grShared.js'

/**
 * Fig. - How thick a strained layer can grow.
 *
 * The Matthews-Blakeslee critical thickness of InGaAs on GaAs against the
 * indium fraction x, on a log axis. More indium means a larger lattice
 * constant, a larger mismatch and a thinner layer before dislocations pay
 * off. Pure InAs (x = 1) would allow only 4.19 nm, but it does not get that
 * far: at about 1.7 monolayers it breaks into islands, the quantum dots.
 */

const XS = [
  { value: 0.05, label: 'x = 0.05' },
  { value: 0.1, label: 'x = 0.1' },
  { value: 0.2, label: 'x = 0.2' },
  { value: 0.3, label: 'x = 0.3' },
]
const W = 280
const H = 180

export default function GrStrain() {
  const [x, setX] = useState(0.2)
  const left = 30
  const right = W - 8
  const top = 8
  const bottom = H - 26
  const sx = lin(0, 0.4, left, right)
  const sy = logScale(10, 1000, bottom, top)
  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const xi = 0.03 + (0.37 * i) / 80
    d += `${i ? 'L' : 'M'}${sx(xi).toFixed(1)} ${sy(ingaasCritical(xi)).toFixed(1)}`
  }
  const f = mismatch(ingaas(x), LATTICE.GaAs)
  const hc = ingaasCritical(x)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Indium fraction" options={XS} value={x} onChange={setX} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img" aria-label={`Indium fraction ${x}: mismatch ${num(f * 100, 2)} percent, critical thickness ${sig3(hc)} nanometres.`}>
        <CsLogAxes sx={(v) => v} sy={sy} x0={2} x1={3} y0={10} y1={1000} left={left} right={right} top={top} bottom={bottom}
          yLabel="critical thickness (nm)" />
        {[0, 0.1, 0.2, 0.3, 0.4].map((t) => (
          <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">indium fraction x</text>
        <text x={right - 4} y={top + 16} fontSize="7" textAnchor="end" fill="var(--text-muted)">thicker: dislocations</text>
        <text x={left + 6} y={bottom - 6} fontSize="7" fill="var(--text-muted)">thinner: strained, perfect</text>
        <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <circle cx={sx(x)} cy={sy(hc)} r="3.2" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Lattice constant: <b>{num(ingaas(x) * 1e9, 4)} nm</b></span>
        <span>Mismatch: <b>{num(f * 100, 2)}%</b></span>
        <span>Critical thickness: <b>{sig3(hc)} nm</b></span>
        <span>Pure InAs: <b>{sig3(criticalThickness(mismatch(LATTICE.InAs, LATTICE.GaAs)) * 1e9)} nm</b></span>
      </p>
    </div>
  )
}
