import { useState } from 'react'
import { successProbability, successCeiling, groverIterations, firstAllowedT } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - success probability against queries, with the ceiling.
 *
 * Dots: Grover's success sin²((2T+1)θ). Line: the ceiling (1 + 2T√N)/N that
 * the hybrid argument puts on any T-query algorithm that must find every
 * item. The shaded strip is where the ceiling is below 2/3, so no algorithm
 * succeeds there. The dashed mark is (π/4)√N.
 */

const SIZES = [16, 64, 256]
const W = 300
const H = 170
const P = 30

export default function LbCeiling() {
  const [N, setN] = useState(64)
  const Tmax = groverIterations(N) + 2
  const sx = (t) => P + (W - 2 * P) * (t / Tmax)
  const sy = (p) => H - P - (H - 2 * P) * p
  const forbid = firstAllowedT(N)
  const ts = Array.from({ length: Tmax + 1 }, (_, t) => t)
  const opt = (Math.PI / 4) * Math.sqrt(N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of items N">
        {SIZES.map((s) => (
          <button key={s} type="button" className={`fig-dm-chip${N === s ? ' is-on' : ''}`} aria-pressed={N === s} onClick={() => setN(s)}>
            N = {s}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N ${N}: no algorithm reaches 2/3 below ${forbid} queries; Grover peaks at ${groverIterations(N)}.`}>
        <rect x={P} y={P} width={Math.max(0, sx(forbid) - P)} height={H - 2 * P} fill="var(--surface-soft)" />
        <text x={P + 4} y={P + 12} fontSize="9" fill="var(--text-muted)">forbidden</text>
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={sy(2 / 3)} x2={W - P} y2={sy(2 / 3)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={P - 4} y={sy(2 / 3) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">2/3</text>
        <line x1={sx(opt)} y1={P} x2={sx(opt)} y2={H - P} stroke="var(--ch-accent)" strokeDasharray="2 3" />
        <text x={sx(opt)} y={P - 4} fontSize="9" textAnchor="middle" fill="var(--ch-accent)">(π/4)√N</text>
        <polyline fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" points={ts.map((t) => `${sx(t)},${sy(successCeiling(N, t))}`).join(' ')} />
        {ts.map((t) => <circle key={t} cx={sx(t)} cy={sy(successProbability(N, t))} r="3.5" fill="var(--signal)" />)}
        {ts.filter((t) => Tmax <= 8 || t % 2 === 0).map((t) => (
          <text key={t} x={sx(t)} y={H - P + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">queries T</text>
      </svg>
      <p className="fig-dm-readout">
        <span>forbidden below T = <b>{forbid}</b></span>
        <span>Grover peaks at T = <b>{groverIterations(N)}</b>, P = <b>{successProbability(N, groverIterations(N)).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`N ${N}: forbidden below ${forbid} queries. Grover peaks at ${groverIterations(N)} with ${successProbability(N, groverIterations(N)).toFixed(4)}.`} />
    </div>
  )
}
