import { useMemo, useState } from 'react'
import { phaseSpread } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one shot is a coin flip; N shots pin the phase to 1/(C√N).
 *
 * The true phase is π/2, the steepest point. Each experiment takes N shots,
 * counts the 1s and inverts P = (1 − C cos φ)/2 to estimate φ. The histogram
 * is 400 such experiments (seeded). Its spread lands on 1/(C√N).
 */

const W = 300
const H = 140
const PAD = 26
const SHOTS = [100, 400, 1000, 10000]
const BINS = 31
const HALF = 0.5 // rad either side of π/2

export default function RamseyShots() {
  const [n, setN] = useState(400)
  const [c, setC] = useState(1)
  const res = useMemo(() => phaseSpread({ shots: n, contrast: c, repeats: 400, seed: 3 }), [n, c])
  const counts = new Array(BINS).fill(0)
  for (const e of res.estimates) {
    const k = Math.floor(((e - Math.PI / 2 + HALF) / (2 * HALF)) * BINS)
    if (k >= 0 && k < BINS) counts[k] += 1
  }
  const top = Math.max(...counts, 1)
  const bw = (W - 2 * PAD) / BINS
  const sx = (x) => PAD + ((x - Math.PI / 2 + HALF) / (2 * HALF)) * (W - 2 * PAD)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Shots per experiment">
        {SHOTS.map((s) => (
          <button key={s} type="button" aria-pressed={n === s} className={`fig-dm-chip${n === s ? ' is-on' : ''}`} onClick={() => setN(s)}>
            N = {s.toLocaleString('en-US')}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Contrast C</span>
          <input type="range" min="0.5" max="1" step="0.1" value={c} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Contrast C" aria-valuetext={c.toFixed(1)} />
          <b>{c.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Histogram of 400 phase estimates with ${n} shots each. Spread ${res.sd.toFixed(3)} radians against a predicted ${res.predicted.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        {counts.map((k, i) => (
          <rect key={i} x={PAD + i * bw + 1} y={H - PAD - ((H - 2 * PAD) * k) / top} width={bw - 2} height={((H - 2 * PAD) * k) / top} fill="var(--ch-accent)" opacity="0.75" />
        ))}
        <line x1={sx(Math.PI / 2)} y1={PAD - 6} x2={sx(Math.PI / 2)} y2={H - PAD} stroke="var(--signal)" strokeDasharray="3 3" />
        <line x1={sx(Math.PI / 2 - res.predicted)} y1={PAD} x2={sx(Math.PI / 2 + res.predicted)} y2={PAD} stroke="var(--signal)" strokeWidth="2" />
        <text x={sx(Math.PI / 2)} y={PAD - 9} fontSize="9" textAnchor="middle" fill="var(--text-muted)">π/2 ± 1/(C√N)</text>
        {[-0.5, 0, 0.5].map((d) => (
          <text key={d} x={sx(Math.PI / 2 + d)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">
            {d === 0 ? 'π/2' : `π/2 ${d < 0 ? '−' : '+'} 0.5`}
          </text>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Spread of the estimates: <b>{res.sd.toFixed(4)} rad</b></span>
        <span>Predicted 1/(C√N): <b>{res.predicted.toFixed(4)} rad</b></span>
      </p>
      <SettledReadout text={`${n} shots, contrast ${c.toFixed(1)}: spread ${res.sd.toFixed(4)} radians, predicted ${res.predicted.toFixed(4)}.`} />
    </div>
  )
}
