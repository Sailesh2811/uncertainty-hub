import { useMemo, useState } from 'react'
import { runningFrequency, standardError } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - frequencies settle on the probability as the shots grow.
 *
 * One stream of seeded shots of a bit that is 1 with probability p. The
 * curve is the running frequency of 1 after n shots, n from 1 to 10,000 on a
 * log axis. The shaded funnel is p ± 2 standard errors, √(p(1 − p)/n). Each
 * new seed is a new run: the early part changes a lot, the late part hardly.
 */

const W = 300
const H = 170
const PAD = 32
const N_MAX = 10000
const sx = (n) => PAD + ((W - 2 * PAD) * Math.log10(n)) / Math.log10(N_MAX)
const sy = (f) => H - PAD - (H - 2 * PAD) * f
const CHECK = Array.from({ length: 81 }, (_, i) => Math.round(10 ** (i / 20))).filter((n, i, a) => a.indexOf(n) === i)
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }

export default function ProbConverge() {
  const [p, setP] = useState(0.3)
  const [seed, setSeed] = useState(1)
  const run = useMemo(() => runningFrequency([1 - p, p], 1, CHECK, seed), [p, seed])
  const at = (n) => run.find((r) => r.n === n).f
  const pts = run.map((r) => `${sx(r.n)},${sy(r.f)}`).join(' ')
  const upper = CHECK.map((n) => `${sx(n)},${sy(Math.min(1, p + 2 * standardError(p, n)))}`)
  const lower = [...CHECK].reverse().map((n) => `${sx(n)},${sy(Math.max(0, p - 2 * standardError(p, n)))}`)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>p(1)</span>
          <input type="range" min="0.05" max="0.95" step="0.05" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Probability of 1" aria-valuetext={p.toFixed(2)} />
          <b>{p.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New run</button>
          <button type="button" className="fig-dm-chip" onClick={() => setSeed(1)} disabled={seed === 1}>Seed 1</button>
          <span className="fig-dm-note">seed <b>{seed}</b></span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Running frequency of 1 against shots. After 10 shots ${at(10).toFixed(2)}, after 100 ${at(100).toFixed(2)}, after 1,000 ${at(1000).toFixed(3)}, after 10,000 ${at(10000).toFixed(3)}. The probability is ${p.toFixed(2)}.`}>
        <polygon points={[...upper, ...lower].join(' ')} fill="var(--ch-accent)" opacity="0.12" />
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(1)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(p)} x2={W - PAD} y2={sy(p)} stroke="var(--ch-accent)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(p) - 4} fontSize="9" textAnchor="end" fill="var(--text-secondary)">p = {p.toFixed(2)}</text>
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        {[1, 10, 100, 1000, 10000].map((n) => (
          <text key={n} x={sx(n)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{n.toLocaleString('en-US')}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">shots n (log scale)</text>
        <polyline points={pts} fill="none" stroke="var(--signal)" strokeWidth="1.8" />
      </svg>

      <p className="fig-dm-readout">
        <span>n = 10: <b>{at(10).toFixed(2)}</b></span>
        <span>n = 100: <b>{at(100).toFixed(2)}</b></span>
        <span>n = 1,000: <b>{at(1000).toFixed(3)}</b></span>
        <span>n = 10,000: <b>{at(10000).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Seed ${seed}, p ${p.toFixed(2)}: frequency after 10,000 shots ${at(10000).toFixed(4)}.`} />
    </div>
  )
}
