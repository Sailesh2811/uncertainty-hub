import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { spacing, gratingAngle, maxOrder } from '../../../lib/lab/optics.js'

/**
 * Fig. - a diffraction grating.
 *
 * Light hits a grating at normal incidence and leaves in orders m at
 * d sin θ = m λ. The figure draws every order that exists for the chosen
 * line density and wavelength. Shorter wavelengths bend less; denser
 * gratings bend more and have fewer orders.
 */

const C = { x: 140, y: 150 }
const LEN = 120

export default function ObGrating() {
  const [lines, setLines] = useState(600)
  const [nm, setNm] = useState(633)
  const d = spacing(lines)
  const lambda = nm * 1e-9
  const top = maxOrder(lambda, d)
  const orders = []
  for (let m = -top; m <= top; m += 1) orders.push({ m, a: gratingAngle(m, lambda, d) })
  const first = gratingAngle(1, lambda, d)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Lines per millimetre" value={lines} onChange={setLines}
          options={[300, 600, 1200].map((v) => ({ value: v, label: `${v} per mm` }))} />
        <OsSlider label="Wavelength λ" value={nm} min={400} max={700} step={1} onChange={setNm} aria="Wavelength in nanometres" show={(v) => `${v} nm`} />
      </div>
      <svg viewBox="0 0 280 160" style={svgStyle(20)} role="img"
        aria-label={`${lines} lines per millimetre at ${nm} nanometres: orders up to ${top}, first order at ${first == null ? 'none' : first.toFixed(1)} degrees.`}>
        <line x1={40} y1={C.y} x2={240} y2={C.y} stroke="var(--text-secondary)" strokeWidth="2" strokeDasharray="2 2" />
        <text x={242} y={C.y - 2} fontSize="8" fill="var(--text-muted)">grating</text>
        {orders.map(({ m, a }) => {
          const r = (a * Math.PI) / 180
          return (
            <g key={m}>
              <line x1={C.x} y1={C.y} x2={C.x + LEN * Math.sin(r)} y2={C.y - LEN * Math.cos(r)}
                stroke={m === 0 ? 'var(--text-muted)' : 'var(--signal)'} strokeWidth={m === 0 ? 1.5 : 2} />
              <text x={C.x + (LEN + 10) * Math.sin(r)} y={C.y - (LEN + 10) * Math.cos(r) + 3} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">
                {m === 0 ? '0' : `${m > 0 ? '+' : '−'}${Math.abs(m)}`}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Groove spacing d: <b>{(d * 1e6).toFixed(3)} µm</b></span>
        <span>First order θ: <b>{first == null ? 'none' : `${first.toFixed(1)}°`}</b></span>
        <span>Highest order: <b>{top}</b></span>
      </p>
      <SettledReadout text={`${lines} lines per millimetre at ${nm} nanometres: first order at ${first == null ? 'no angle' : `${first.toFixed(1)} degrees`}, highest order ${top}.`} />
    </div>
  )
}
