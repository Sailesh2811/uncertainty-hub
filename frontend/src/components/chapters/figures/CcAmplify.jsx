import { useState } from 'react'
import { majorityError, chernoffBound } from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - amplification by majority vote.
 *
 * Each run is wrong with probability p. The solid curve is the exact chance
 * that the majority of k runs is wrong (a binomial tail, majorityError); the
 * dashed curve is Hoeffding's bound exp(−2k(½ − p)²). Log scale, 1 down to
 * 10^−8, k odd from 1 to 101.
 */

const W = 300
const H = 170
const PAD = 34
const KMAX = 101
const DECADES = 8
const sx = (k) => PAD + (W - PAD - 10) * ((k - 1) / (KMAX - 1))
const sy = (e) => {
  const l = Math.max(-DECADES, Math.log10(Math.max(e, 1e-12)))
  return 12 + (H - PAD - 12) * (-l / DECADES)
}
const fmt = (e) => (e >= 1e-3 ? e.toFixed(3) : e.toExponential(1).replace('-', '−'))

export default function CcAmplify() {
  const [p, setP] = useState(0.33)
  const [k, setK] = useState(3)
  const ks = []
  for (let j = 1; j <= KMAX; j += 2) ks.push(j)
  const exact = ks.map((j) => `${sx(j)},${sy(majorityError(p, j))}`).join(' ')
  const bound = ks.map((j) => `${sx(j)},${sy(Math.min(1, chernoffBound(p, j)))}`).join(' ')
  const e = majorityError(p, k)
  const b = chernoffBound(p, k)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Error per run p</span>
          <input type="range" min="0.05" max="0.45" step="0.01" value={p} onChange={(ev) => setP(Number(ev.target.value))}
            aria-label="Error per run p" aria-valuetext={p.toFixed(2)} />
          <b>{p.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Runs k</span>
          <input type="range" min="1" max={KMAX} step="2" value={k} onChange={(ev) => setK(Number(ev.target.value))}
            aria-label="Number of runs k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Majority error against runs, log scale. At p ${p.toFixed(2)} and k ${k}, the exact error is ${fmt(e)} and the bound is ${fmt(b)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - 10} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={12} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 2, 4, 6, 8].map((d) => (
          <text key={d} x={PAD - 4} y={sy(10 ** -d) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{d === 0 ? '1' : <>10<tspan dy="-4" fontSize="7">−{d}</tspan></>}</text>
        ))}
        {[1, 51, 101].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={(W + PAD) / 2} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">runs k (majority vote)</text>
        <polyline points={bound} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" strokeWidth="1.5" />
        <polyline points={exact} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(k)} cy={sy(e)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Exact majority error <b>{fmt(e)}</b></span>
        <span>Bound exp(−2k(½ − p)²) <b>{fmt(Math.min(1, b))}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}, ${k} runs: majority wrong with probability ${fmt(e)}; the bound gives ${fmt(Math.min(1, b))}.`} />
    </div>
  )
}
