import { useState } from 'react'
import { pmMean, pmVariance } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the mean and variance of a ±1 outcome.
 *
 * Two bars on a number line at −1 and +1, heights p(−1) and p(+1). The mean
 * p(+1) − p(−1) is the balance point, drawn as a triangle under the line.
 * The shaded band is mean ± one standard deviation, √(1 − mean²).
 */

const W = 280
const H = 150
const PAD = 30
const sx = (x) => PAD + ((W - 2 * PAD) * (x + 1)) / 2
const sy = (p) => H - 40 - (H - 70) * p
const svgStyle = { maxWidth: '20rem', display: 'block', margin: '0 auto', width: '100%' }

export default function ProbMean() {
  const [pp, setPp] = useState(0.8)
  const m = pmMean(pp)
  const v = pmVariance(pp)
  const sd = Math.sqrt(v)
  const lo = Math.max(-1, m - sd)
  const hi = Math.min(1, m + sd)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>p(+1)</span>
          <input type="range" min="0" max="1" step="0.01" value={pp} onChange={(e) => setPp(Number(e.target.value))}
            aria-label="Probability of plus one" aria-valuetext={pp.toFixed(2)} />
          <b>{pp.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`p(+1) is ${pp.toFixed(2)} and p(−1) is ${(1 - pp).toFixed(2)}. Mean ${m.toFixed(2)}, variance ${v.toFixed(2)}.`}>
        <rect x={sx(lo)} y={H - 40} width={sx(hi) - sx(lo)} height="8" fill="var(--signal)" opacity="0.25" />
        <line x1={PAD} y1={H - 40} x2={W - PAD} y2={H - 40} stroke="var(--border-strong)" />
        {[-1, -0.5, 0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={sx(t)} y1={H - 43} x2={sx(t)} y2={H - 37} stroke="var(--border-strong)" />
            <text x={sx(t)} y={H - 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
          </g>
        ))}
        <rect x={sx(-1) - 12} y={sy(1 - pp)} width="24" height={H - 40 - sy(1 - pp)} fill="var(--ch-accent)" opacity="0.85" />
        <rect x={sx(1) - 12} y={sy(pp)} width="24" height={H - 40 - sy(pp)} fill="var(--ch-accent)" opacity="0.85" />
        <text x={sx(-1)} y={sy(1 - pp) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{(1 - pp).toFixed(2)}</text>
        <text x={sx(1)} y={sy(pp) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{pp.toFixed(2)}</text>
        <path d={`M ${sx(m)} ${H - 40} l -6 10 l 12 0 z`} fill="var(--text-primary)" />
        <text x={sx(m)} y={H - 46} fontSize="9" textAnchor="middle" fill="var(--text-primary)">mean</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Mean: <b>{m.toFixed(2)}</b></span>
        <span>Variance: <b>{v.toFixed(2)}</b></span>
        <span>Standard deviation: <b>{sd.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`p(+1) ${pp.toFixed(2)}: mean ${m.toFixed(2)}, variance ${v.toFixed(2)}.`} />
    </div>
  )
}
