import { useState } from 'react'
import { cabs, cphase } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle, signed } from './deShared.js'

/**
 * Fig. a Python complex number on the plane.
 *
 * Two sliders set z.real and z.imag. The arrow is z; the readouts are what
 * abs(z) and cmath.phase(z) return, the phase also in degrees, and abs(z)**2,
 * the probability an amplitude of that size gives.
 */

const W = 220
const H = 200
const C = 110
const U = 20 // pixels per unit
const sx = (x) => C + x * U
const sy = (y) => C - y * U

export default function PaComplex() {
  const [re, setRe] = useState(3)
  const [im, setIm] = useState(4)
  const r = cabs(re, im)
  const ph = cphase(re, im)
  const fmt = (v) => signed(v, 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>z.real</span>
          <input type="range" min="-4" max="4" step="0.5" value={re} onChange={(e) => setRe(Number(e.target.value))}
            aria-label="Real part" aria-valuetext={fmt(re)} />
          <b>{fmt(re)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>z.imag</span>
          <input type="range" min="-4" max="4" step="0.5" value={im} onChange={(e) => setIm(Number(e.target.value))}
            aria-label="Imaginary part" aria-valuetext={fmt(im)} />
          <b>{fmt(im)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img"
        aria-label={`z is ${fmt(re)} plus ${fmt(im)} j. Its size is ${r.toFixed(3)} and its phase ${ph.toFixed(4)} radians.`}>
        <line x1={sx(-5)} y1={C} x2={sx(5)} y2={C} stroke="var(--border-strong)" />
        <line x1={C} y1={sy(-4.5)} x2={C} y2={sy(4.5)} stroke="var(--border-strong)" />
        <text x={sx(5) - 2} y={C - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">real</text>
        <text x={C + 4} y={sy(4.5) + 8} fontSize="8" fill="var(--text-muted)">imag</text>
        {[-4, -2, 2, 4].map((t) => (
          <g key={t}>
            <text x={sx(t)} y={C + 11} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{signed(t)}</text>
            <text x={C - 4} y={sy(t) + 3} fontSize="7" textAnchor="end" fill="var(--text-muted)">{signed(t)}</text>
          </g>
        ))}
        {r > 0 && (
          <path d={`M ${C + 14} ${C} A 14 14 0 ${Math.abs(ph) > Math.PI ? 1 : 0} ${ph > 0 ? 0 : 1} ${C + 14 * Math.cos(ph)} ${C - 14 * Math.sin(ph)}`}
            fill="none" stroke="var(--text-secondary)" />
        )}
        <line x1={C} y1={C} x2={sx(re)} y2={sy(im)} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(re)} cy={sy(im)} r="3.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>abs(z): <b>{r.toFixed(3)}</b></span>
        <span>cmath.phase(z): <b>{signed(ph, 4)}</b> rad ({signed((ph * 180) / Math.PI, 1)}°)</span>
        <span>abs(z) ** 2: <b>{(r * r).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`z = ${fmt(re)} + ${fmt(im)}j: abs ${r.toFixed(3)}, phase ${ph.toFixed(4)} radians.`} />
    </div>
  )
}
