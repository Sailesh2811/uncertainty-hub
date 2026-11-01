import { useMemo, useState } from 'react'
import { photonCounts, meanSd } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './snScales.js'

/**
 * Fig. - photoelectron counts in equal windows are Poisson.
 *
 * 2,000 counting windows, seed 1, each a Poisson draw with mean N. The bars
 * are a histogram of the counts, centred on N and four √N either side. The
 * spread, the standard deviation, comes out at √N: 10.02 for N = 100.
 */

const W = 280
const H = 140
const MEANS = [
  { value: 10, label: 'N = 10' },
  { value: 100, label: 'N = 100' },
  { value: 1000, label: 'N = 1,000' },
]
const BINS = 24

export default function CsShot() {
  const [n, setN] = useState(100)
  const counts = useMemo(() => photonCounts(n, 2000, 1), [n])
  const { mean, sd } = meanSd(counts)
  const half = 4 * Math.sqrt(n)
  const lo = Math.max(0, n - half)
  const hi = n + half
  const width = (hi - lo) / BINS
  const bins = new Array(BINS).fill(0)
  for (const c of counts) {
    const k = Math.floor((c - lo) / width)
    if (k >= 0 && k < BINS) bins[k] += 1
  }
  const top = Math.max(...bins)
  const L = 14
  const R = W - 10
  const B = H - 24
  const bw = (R - L) / BINS
  const sx = (v) => L + ((R - L) * (v - lo)) / (hi - lo)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Mean count" options={MEANS} value={n} onChange={setN} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Histogram of 2,000 counts with mean ${n}. Measured mean ${mean.toFixed(2)}, standard deviation ${sd.toFixed(2)}.`}>
        <line x1={L} y1={B} x2={R} y2={B} stroke="var(--border-strong)" />
        {bins.map((b, i) => (
          <rect key={i} x={L + i * bw + 0.5} y={B - ((B - 10) * b) / top} width={bw - 1} height={((B - 10) * b) / top}
            fill="var(--ch-accent)" opacity="0.8" />
        ))}
        <line x1={sx(mean - sd)} y1={B + 4} x2={sx(mean + sd)} y2={B + 4} stroke="var(--signal)" strokeWidth="2" />
        <text x={sx(n)} y={B + 16} fontSize="8" textAnchor="middle" fill="var(--signal)">mean ± one standard deviation</text>
        <text x={L} y={B + 16} fontSize="8" fill="var(--text-muted)">{Math.round(lo)}</text>
        <text x={R} y={B + 16} fontSize="8" textAnchor="end" fill="var(--text-muted)">{Math.round(hi)}</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Mean: <b>{mean.toFixed(2)}</b></span>
        <span>Standard deviation: <b>{sd.toFixed(2)}</b></span>
        <span>√N: <b>{Math.sqrt(n).toFixed(2)}</b></span>
        <span>Spread / mean: <b>{(sd / mean).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Mean count ${n}: standard deviation ${sd.toFixed(2)}, against the square root ${Math.sqrt(n).toFixed(2)}.`} />
    </div>
  )
}
