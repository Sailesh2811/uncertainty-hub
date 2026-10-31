import { useState } from 'react'
import { polyMul, ringMatrix, RING_WORKED } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { num } from './lwShared.js'

/**
 * Fig. - one ring element is a whole matrix.
 *
 * Multiplying by a in Z[x]/(x⁴ + 1) is a linear map, so it has a 4 × 4
 * matrix. Column j is a times xʲ: the coefficients of a shifted down j
 * places, with whatever passes x³ wrapping to the top with its sign flipped
 * (x⁴ = −1). Wrapped entries are drawn on a tinted cell. Four numbers fix all
 * sixteen entries; the product with s is the same either way.
 */

const PRESETS = {
  worked: { label: 'a = 1 + 2x + 3x³', a: RING_WORKED.a },
  x: { label: 'a = x', a: [0, 1, 0, 0] },
  sum: { label: 'a = 1 + x', a: [1, 1, 0, 0] },
}

const poly = (c) => {
  const terms = c.map((v, i) => (v === 0 ? null : { v, i })).filter(Boolean)
  if (!terms.length) return '0'
  return terms.map(({ v, i }, k) => {
    const mag = Math.abs(v)
    const body = i === 0 ? String(mag) : `${mag === 1 ? '' : mag}x${['', '', '²', '³'][i]}`
    const sign = v < 0 ? (k ? ' − ' : '−') : (k ? ' + ' : '')
    return `${sign}${body}`
  }).join('')
}

const C = 30
export default function LwRing() {
  const [which, setWhich] = useState('worked')
  const a = PRESETS[which].a
  const M = ringMatrix(a)
  const prod = polyMul(a, RING_WORKED.s)
  const W = 4 * C + 2
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Ring element" options={Object.entries(PRESETS).map(([value, v]) => ({ value, label: v.label }))} value={which} onChange={setWhich} />
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(9)} role="img"
        aria-label={`The matrix of multiplication by ${poly(a)}: rows ${M.map((r) => r.map((x) => num(x, 0)).join(' ')).join('; ')}.`}>
        {M.map((row, i) => row.map((v, j) => (
          <g key={`${i}-${j}`}>
            <rect x={1 + j * C} y={1 + i * C} width={C} height={C}
              fill={i < j ? 'var(--ch-accent)' : 'var(--surface-soft)'} fillOpacity={i < j ? 0.12 : 1} stroke="var(--border)" />
            <text x={1 + j * C + C / 2} y={1 + i * C + C / 2 + 4} fontSize="11" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{num(v, 0)}</text>
          </g>
        )))}
      </svg>
      <p className="fig-dm-readout">
        <span>a = <b>{poly(a)}</b></span>
        <span>s = {poly(RING_WORKED.s)}</span>
        <span>a · s = <b>{poly(prod)}</b></span>
        <span>4 stored numbers, 16 matrix entries</span>
      </p>
    </div>
  )
}
