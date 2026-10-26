import { useState } from 'react'
import { bbpssw, purifyTrace } from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the BBPSSW map and its fixed point.
 *
 * The curve is F' against F for one round on Werner pairs, the diagonal is
 * F' = F. Where the curve is above the diagonal a round helps; it crosses at
 * F = 1/2 (and at 1). The staircase follows a start fidelity F0 through four
 * rounds. Below 1/2 the staircase walks down towards 1/4.
 */

const W = 260
const H = 220
const P = 30
const sx = (f) => P + (W - 2 * P) * ((f - 0.25) / 0.75)
const sy = (f) => H - P - (H - 2 * P) * ((f - 0.25) / 0.75)
const CURVE = Array.from({ length: 76 }, (_, k) => 0.25 + k / 100)
  .map((f) => `${sx(f).toFixed(1)},${sy(bbpssw(f).fidelity).toFixed(1)}`).join(' ')

export default function RepBbpsswMap() {
  const [f0, setF0] = useState(0.7)
  const trace = purifyTrace('bbpssw', f0, 4)
  const one = bbpssw(f0)
  let stairs = `M${sx(f0)},${sy(f0)}`
  for (let k = 1; k < trace.length; k += 1) {
    const a = trace[k - 1].fidelity
    const b = trace[k].fidelity
    stairs += ` L${sx(a)},${sy(b)} L${sx(b)},${sy(b)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Start F0</span>
          <input type="range" min="0.3" max="0.98" step="0.01" value={f0} onChange={(e) => setF0(Number(e.target.value))}
            aria-label="Start fidelity F0" aria-valuetext={f0.toFixed(2)} />
          <b>{f0.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '20rem', display: 'block', marginInline: 'auto' }}
        aria-label={`BBPSSW map. From F0 ${f0.toFixed(2)}, one round gives ${one.fidelity.toFixed(3)}; four rounds give ${trace[4].fidelity.toFixed(3)}.`}>
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
        <line x1={sx(0.25)} y1={sy(0.25)} x2={sx(1)} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <polyline points={CURVE} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={stairs} fill="none" stroke="var(--signal)" strokeWidth="1.3" />
        <circle cx={sx(0.5)} cy={sy(0.5)} r="3.5" fill="var(--text-primary)" />
        <text x={sx(0.5) + 6} y={sy(0.5) + 12} fontSize="9" fill="var(--text-secondary)">fixed point 1/2</text>
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <text key={t} x={sx(t)} y={H - P + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">F before a round</text>
        <text x={10} y={P - 10} fontSize="10" fill="var(--text-secondary)">F after</text>
      </svg>

      <p className="fig-dm-readout">
        <span>One round: <b>{one.fidelity.toFixed(3)}</b></span>
        <span>Success N: <b>{one.success.toFixed(3)}</b></span>
        <span>After four: <b>{trace[4].fidelity.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`From ${f0.toFixed(2)}, one round gives ${one.fidelity.toFixed(3)} with success ${one.success.toFixed(3)}; four rounds give ${trace[4].fidelity.toFixed(3)}.`} />
    </div>
  )
}
