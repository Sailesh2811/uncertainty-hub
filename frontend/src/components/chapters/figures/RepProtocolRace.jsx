import { useState } from 'react'
import { purifyTrace, roundsToReach } from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - BBPSSW against DEJMPS from the same start.
 *
 * Both protocols start from Werner pairs of fidelity F0 and run up to ten
 * rounds. BBPSSW twirls back to a Werner state after every round; DEJMPS
 * keeps the Bell-diagonal weights and rotates before the CNOTs. The dashed
 * line is the target 0.99. The readout gives the rounds each needs to reach
 * it and the raw pairs that costs.
 */

const W = 280
const H = 170
const P = 30
const R = 10
const sx = (r) => P + (W - 2 * P) * (r / R)
const sy = (f) => H - P - (H - 2 * P) * ((f - 0.5) / 0.5)
const TARGET = 0.99

function line(trace) {
  return trace.map((t) => `${sx(t.round).toFixed(1)},${sy(Math.max(0.5, t.fidelity)).toFixed(1)}`).join(' ')
}

export default function RepProtocolRace() {
  const [f0, setF0] = useState(0.8)
  const b = purifyTrace('bbpssw', f0, R)
  const d = purifyTrace('dejmps', f0, R)
  const nb = roundsToReach('bbpssw', f0, TARGET)
  const nd = roundsToReach('dejmps', f0, TARGET)
  const cost = (trace, n) => (n === null || n > R ? null : trace[n].pairs)
  const cb = cost(b, nb)
  const cd = cost(d, nd)
  const show = (n, c) => (n === null ? 'never' : `${n} rounds${c ? `, ${c.toFixed(1)} pairs` : ''}`)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Start F0</span>
          <input type="range" min="0.55" max="0.95" step="0.01" value={f0} onChange={(e) => setF0(Number(e.target.value))}
            aria-label="Start fidelity F0" aria-valuetext={f0.toFixed(2)} />
          <b>{f0.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`From ${f0.toFixed(2)}: BBPSSW reaches 0.99 in ${show(nb)}, DEJMPS in ${show(nd)}.`}>
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={sy(TARGET)} x2={W - P} y2={sy(TARGET)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - P} y={sy(TARGET) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">0.99</text>
        <polyline points={line(b)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
        <polyline points={line(d)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {[0, 5, 10].map((t) => (
          <text key={t} x={sx(t)} y={H - P + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        {[0.5, 0.75, 1].map((t) => (
          <text key={t} x={P - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">rounds</text>
        <text x={W - P - 4} y={sy(0.62)} fontSize="9" textAnchor="end" fill="var(--text-secondary)">grey: BBPSSW</text>
        <text x={W - P - 4} y={sy(0.56)} fontSize="9" textAnchor="end" fill="var(--ch-accent-text)">accent: DEJMPS</text>
      </svg>

      <p className="fig-dm-readout">
        <span>BBPSSW to 0.99: <b>{show(nb, cb)}</b></span>
        <span>DEJMPS to 0.99: <b>{show(nd, cd)}</b></span>
      </p>
      <SettledReadout text={`From ${f0.toFixed(2)}: BBPSSW reaches 0.99 in ${show(nb, cb)}, DEJMPS in ${show(nd, cd)}.`} />
    </div>
  )
}
