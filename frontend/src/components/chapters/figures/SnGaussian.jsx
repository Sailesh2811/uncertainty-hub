import { useState } from 'react'
import { normalPdf, within } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle, lin, points } from './snScales.js'

/**
 * Fig. - the Gaussian and the 68, 95, 99.7 rule.
 *
 * The Gaussian with mean μ and standard deviation σ, with the band μ ± kσ
 * shaded. The slider sets k; the readout is the probability inside the band,
 * erf(k/√2).
 */

const W = 300
const H = 160
const PAD = 22
const sx = lin(-4, 4, PAD, W - PAD)
const sy = lin(0, 0.42, H - 30, 12)
const tick = (t) => (t === 0 ? 'μ' : `${t < 0 ? '−' : '+'}${Math.abs(t) === 1 ? '' : Math.abs(t)}σ`)

export default function SnGaussian() {
  const [k, setK] = useState(1)
  const p = within(k)
  const xs = Array.from({ length: 161 }, (_, i) => -4 + i / 20)
  const curve = points(xs, xs.map((x) => normalPdf(x)), sx, sy)
  const fill = Array.from({ length: 61 }, (_, i) => -k + (2 * k * i) / 60)
  const area = `${sx(-k)},${sy(0)} ${points(fill, fill.map((x) => normalPdf(x)), sx, sy)} ${sx(k)},${sy(0)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>k</span>
          <input type="range" min="0.5" max="3" step="0.5" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Half width k in standard deviations" aria-valuetext={k.toFixed(1)} />
          <b>{k.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Gaussian with the band from mu minus ${k} sigma to mu plus ${k} sigma shaded. Probability inside ${p.toFixed(3)}.`}>
        <polygon points={area} fill="var(--signal)" opacity="0.25" />
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
          <g key={t}>
            <line x1={sx(t)} y1={sy(0)} x2={sx(t)} y2={sy(0) + 3} stroke="var(--border-strong)" />
            <text x={sx(t)} y={sy(0) + 13} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tick(t)}</text>
          </g>
        ))}
        <polyline points={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        <text x={sx(0)} y={sy(0.2)} fontSize="11" textAnchor="middle" fill="var(--text-primary)">{(100 * p).toFixed(1)}%</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Inside μ ± {k.toFixed(1)}σ: <b>{p.toFixed(4)}</b></span>
        <span>Outside: <b>{(1 - p).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Within ${k.toFixed(1)} standard deviations: ${p.toFixed(4)}.`} />
    </div>
  )
}
