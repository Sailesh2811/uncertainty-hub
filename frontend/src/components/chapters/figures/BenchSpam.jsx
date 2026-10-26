import { useState } from 'react'
import { survivalCurve, directError, spamA, pFromError } from '../../../lib/quantum/benchmarking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - preparation and readout errors against one gate's error.
 *
 * One X gate with depolarising error r, read directly: prepare |0⟩, apply X,
 * measure. The wrong-answer rate is ½ − (1 − 2ε)² (1 − 2r)/2, dominated by the
 * SPAM error ε. The decay curve A p^m + ½ over many gates has the same slope
 * p = 1 − 2r for every ε: SPAM moves A only.
 */

const W = 300
const H = 160
const PAD = 32
const MMAX = 1500
const sx = (m) => PAD + (W - 2 * PAD) * (m / MMAX)
const sy = (y) => H - PAD - (H - 2 * PAD) * ((y - 0.4) / 0.6)

function path(r, eps) {
  const pts = []
  for (let m = 0; m <= MMAX; m += 30) pts.push(`${sx(m).toFixed(1)},${sy(survivalCurve(m, r, eps)).toFixed(1)}`)
  return `M${pts.join('L')}`
}

export default function BenchSpam() {
  const [r, setR] = useState(0.001)
  const [eps, setEps] = useState(0.02)
  const direct = directError(r, eps)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Gate error r</span>
          <input type="range" min="0.0005" max="0.01" step="0.0005" value={r} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Gate error r" aria-valuetext={r.toFixed(4)} />
          <b>{r.toFixed(4)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>SPAM ε</span>
          <input type="range" min="0" max="0.05" step="0.005" value={eps} onChange={(e) => setEps(Number(e.target.value))}
            aria-label="SPAM error epsilon" aria-valuetext={eps.toFixed(3)} />
          <b>{eps.toFixed(3)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Survival against sequence length. Without SPAM the curve starts at 1; with SPAM ${eps.toFixed(3)} it starts lower, at ${(spamA(eps) + 0.5).toFixed(3)}, and decays at the same rate p = ${pFromError(r).toFixed(4)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0.5)} x2={W - PAD} y2={sy(0.5)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(0.5) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">B = ½</text>
        {[0, 500, 1000, 1500].map((m) => (
          <text key={m} x={sx(m)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{m}</text>
        ))}
        {[0.5, 0.75, 1].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">sequence length m</text>
        <path d={path(r, 0)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="5 3" />
        <path d={path(r, eps)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={sx(60)} y={sy(1) - 3} fontSize="9" fill="var(--text-muted)">no SPAM</text>
      </svg>

      <p className="fig-dm-readout">
        <span>One X gate, read directly: error <b>{direct.toFixed(4)}</b></span>
        <span>True gate error: <b>{r.toFixed(4)}</b></span>
        <span>A = (1 − 2ε)²/2 = <b>{spamA(eps).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Gate error ${r.toFixed(4)}, SPAM ${eps.toFixed(3)}: one gate read directly shows ${direct.toFixed(4)}. The decay rate is the same with or without SPAM.`} />
    </div>
  )
}
