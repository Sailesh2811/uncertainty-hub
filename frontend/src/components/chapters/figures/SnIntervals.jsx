import { useMemo, useState } from 'react'
import { intervalRuns } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - twenty 95% confidence intervals.
 *
 * Twenty repeats of one experiment: average n readings of a quantity whose
 * true value is 5.00, each reading with σ = 0.2. Each row is one repeat's
 * mean with its interval x̄ ± 1.96 σ/√n. About 19 of 20 intervals cross the
 * dashed true value; the ones that miss are drawn hollow and dark.
 */

const MU = 5
const SIGMA = 0.2
const RUNS = 20
const W = 300
const H = 200
const sx = lin(4.7, 5.3, 24, W - 16)
const sy = (i) => 14 + i * 8.4

export default function SnIntervals() {
  const [n, setN] = useState(25)
  const [seed, setSeed] = useState(1)
  const runs = useMemo(() => intervalRuns({ mu: MU, sigma: SIGMA, n, runs: RUNS, seed }), [n, seed])
  const hits = runs.filter((r) => r.covers).length
  const half = (1.96 * SIGMA) / Math.sqrt(n)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Readings per experiment n" value={n} onChange={setN}
          options={[4, 25, 100].map((v) => ({ value: v, label: `n = ${v}` }))} />
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New repeats</button>
          <button type="button" className="fig-dm-chip" onClick={() => setSeed(1)} disabled={seed === 1}>Seed 1</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Twenty 95 percent intervals of half width ${half.toFixed(3)}; ${hits} of 20 cover the true value 5.`}>
        <line x1={sx(MU)} y1={6} x2={sx(MU)} y2={H - 20} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        {runs.map((r, i) => (
          <g key={i}>
            <line x1={sx(Math.max(4.7, r.lo))} y1={sy(i)} x2={sx(Math.min(5.3, r.hi))} y2={sy(i)}
              stroke={r.covers ? 'var(--ch-accent)' : 'var(--text-primary)'} strokeWidth="1.6" />
            <circle cx={sx(r.xbar)} cy={sy(i)} r="2.6"
              fill={r.covers ? 'var(--ch-accent)' : 'var(--surface)'} stroke={r.covers ? 'none' : 'var(--text-primary)'} />
          </g>
        ))}
        {[4.8, 4.9, 5, 5.1, 5.2].map((t) => (
          <text key={t} x={sx(t)} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t.toFixed(1)}</text>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Half width 1.96σ/√n: <b>{half.toFixed(3)}</b></span>
        <span>Intervals covering 5.00: <b>{hits} of {RUNS}</b></span>
        <span>Seed: <b>{seed}</b></span>
      </p>
      <SettledReadout text={`n ${n}, seed ${seed}: ${hits} of 20 intervals cover the true value.`} />
    </div>
  )
}
