import { useState } from 'react'
import { expDecay, gaussDecay, TAU } from '../../../lib/qcomm/memories.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num } from './qmShared.js'

/**
 * Fig. - Two ways a stored excitation fades.
 *
 * Efficiency against storage time for two memories that both fall to 1/e
 * at 159 ns. Solid: Gaussian dephasing of an ensemble whose detunings
 * spread with σ = 2π × 1 MHz, e^(−σ²t²). Dashed: exponential decay with
 * τ = 1/σ. The Gaussian stays higher at first (0.67 against 0.53 at
 * 100 ns) and then drops faster (0.21 against 0.28 at 200 ns).
 */

const W = 260
const H = 160
const SIGMA = TAU * 1e6
const TIMES = [100, 159, 200, 300]

export default function QmDecay() {
  const [tNs, setT] = useState(100)
  const left = 28
  const right = W - 10
  const top = 10
  const bottom = H - 26
  const sx = lin(0, 400, left, right)
  const sy = lin(0, 1, bottom, top)
  const curve = (f) => {
    let d = ''
    for (let v = 0; v <= 400; v += 4) d += `${v ? 'L' : 'M'}${sx(v).toFixed(1)} ${sy(f(v * 1e-9)).toFixed(1)}`
    return d
  }
  const g = gaussDecay(tNs * 1e-9, SIGMA)
  const e = expDecay(tNs * 1e-9, 1 / SIGMA)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Storage time" options={TIMES.map((v) => ({ value: v, label: `${v} ns` }))} value={tNs} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`After ${tNs} ns: Gaussian dephasing keeps ${num(g, 2)}, exponential decay keeps ${num(e, 2)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, 100, 200, 300, 400].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">storage time (ns)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">efficiency</text>
        <line x1={left} y1={sy(Math.exp(-1))} x2={right} y2={sy(Math.exp(-1))} stroke="var(--border)" strokeDasharray="2 2" />
        <text x={right} y={sy(Math.exp(-1)) - 2} fontSize="7" textAnchor="end" fill="var(--text-muted)">1/e</text>
        <path d={curve((t) => gaussDecay(t, SIGMA))} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve((t) => expDecay(t, 1 / SIGMA))} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1={sx(tNs)} y1={top} x2={sx(tNs)} y2={bottom} stroke="var(--border-strong)" />
        <text x={sx(60)} y={sy(0.93)} fontSize="7" fill="var(--ch-accent, var(--accent))">Gaussian</text>
        <text x={sx(250)} y={sy(0.26)} fontSize="7" fill="var(--text-secondary)">exponential</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Gaussian: <b>{num(g, 2)}</b></span>
        <span>Exponential: <b>{num(e, 2)}</b></span>
      </p>
    </div>
  )
}
