import { useMemo } from 'react'
import { coherence, coherenceTimeNs } from '../../../lib/lab/rf.js'
import { svgStyle, lin } from './snScales.js'
import { num } from './rfShared.js'

/**
 * Fig. - First-order coherence by digital correlation.
 *
 * A 1 MHz linewidth oscillator sampled every 10 ns for 200,000 samples; the
 * correlator averages E*(t)E(t + τ). Points: the measured |g1|, 0.731 at
 * 100 ns, 0.364 at 320 ns and 0.128 at 640 ns. Curve: e^(−π Δν τ). The
 * coherence time 1/(π Δν) is 318 ns, where |g1| = 1/e.
 */

const W = 300
const H = 170
const TMAX = 700

export default function RfCoherence() {
  const pts = useMemo(() => coherence(), [])
  const tc = coherenceTimeNs(1)
  const left = 30
  const right = W - 10
  const top = 10
  const bottom = H - 28
  const sx = lin(0, TMAX, left, right)
  const sy = lin(0, 1, bottom, top)
  let d = ''
  for (let i = 0; i <= 140; i += 1) {
    const t = (TMAX * i) / 140
    d += `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(Math.exp(-t / tc)).toFixed(1)}`
  }
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Measured g1: ${pts.map((p) => `${num(p.measured, 3)} at ${p.tauNs} ns`).join(', ')}. Coherence time ${num(tc, 0)} ns.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v, 1)}</text>
        ))}
        {[0, 200, 400, 600].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">delay τ (ns)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">|g1|</text>
        <path d={d} fill="none" stroke="var(--text-muted)" strokeWidth="1.2" />
        <line x1={sx(tc)} y1={top} x2={sx(tc)} y2={bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        {pts.map((p) => <circle key={p.tauNs} cx={sx(p.tauNs)} cy={sy(p.measured)} r="3.2" fill="var(--signal)" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Coherence time: <b>{num(tc, 0)} ns</b></span>
        {pts.slice(1).map((p) => (
          <span key={p.tauNs}>τ = {p.tauNs} ns: <b>{num(p.measured, 3)}</b> (theory {num(p.theory, 3)})</span>
        ))}
      </p>
    </div>
  )
}
