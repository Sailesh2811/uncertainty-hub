import { useState } from 'react'
import { BASES, expBetween } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle, lin, points } from './snScales.js'

/**
 * Fig. - a probability density and the area under it.
 *
 * The exponential density e^(−x), the time to a decay in units of the mean
 * lifetime. Two sliders set a and b; the shaded area between them is
 * P(a < X < b) = e^(−a) − e^(−b). The height of the curve is not a
 * probability; only an area is.
 */

const W = 300
const H = 160
const PAD = 30
const sx = lin(0, 5, PAD, W - 12)
const sy = lin(0, 1.05, H - PAD, 14)

export default function SnDensity() {
  const [a, setA] = useState(0)
  const [b, setB] = useState(2)
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const p = expBetween(lo, hi)
  const xs = Array.from({ length: 101 }, (_, i) => (5 * i) / 100)
  const curve = points(xs, xs.map(BASES.exponential.pdf), sx, sy)
  const fill = Array.from({ length: 41 }, (_, i) => lo + ((hi - lo) * i) / 40)
  const area = `${sx(lo)},${sy(0)} ${points(fill, fill.map(BASES.exponential.pdf), sx, sy)} ${sx(hi)},${sy(0)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>a</span>
          <input type="range" min="0" max="5" step="0.1" value={a} onChange={(e) => setA(Number(e.target.value))}
            aria-label="Lower limit a" aria-valuetext={a.toFixed(1)} />
          <b>{a.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>b</span>
          <input type="range" min="0" max="5" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value))}
            aria-label="Upper limit b" aria-valuetext={b.toFixed(1)} />
          <b>{b.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Exponential density. The area between ${lo.toFixed(1)} and ${hi.toFixed(1)} is ${p.toFixed(3)}.`}>
        <polygon points={area} fill="var(--signal)" opacity="0.25" />
        <line x1={PAD} y1={sy(0)} x2={W - 12} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(1.05)} stroke="var(--border-strong)" />
        {[0, 1, 2, 3, 4, 5].map((t) => (
          <text key={t} x={sx(t)} y={sy(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <polyline points={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        <text x={(PAD + W) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">time to decay x, in mean lifetimes</text>
        <text x={PAD + 6} y={sy(1.05) + 8} fontSize="9" fill="var(--text-secondary)">density f(x)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>P({lo.toFixed(1)} &lt; X &lt; {hi.toFixed(1)}): <b>{p.toFixed(3)}</b></span>
        <span>Mean: <b>1</b></span>
        <span>Variance: <b>1</b></span>
      </p>
      <SettledReadout text={`Area between ${lo.toFixed(1)} and ${hi.toFixed(1)}: ${p.toFixed(3)}.`} />
    </div>
  )
}
