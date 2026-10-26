import { useState } from 'react'
import { infoRate, optimalRunTime, bestFrequencyError } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - under independent dephasing the GHZ gain disappears.
 *
 * Information about a frequency ω per second of total time, against the run
 * time t, at dephasing rate γ = 10 per second. N separate qubits give
 * N t e^{−2γt}, peaked at t = 1/(2γ); a GHZ state gives N² t e^{−2Nγt},
 * peaked at t = 1/(2Nγ). The two peaks have the same height, N/(2eγ)
 * (Huelga et al. 1997).
 */

const GAMMA = 10
const W = 300
const H = 160
const PAD = 30
const TMAX = 0.12

export default function ProbeDephasing() {
  const [N, setN] = useState(10)
  const peak = N / (2 * Math.E * GAMMA)
  const sx = (t) => PAD + (W - 2 * PAD) * (t / TMAX)
  const sy = (v) => H - PAD - (H - 2 * PAD) * (v / (peak * 1.15))
  const curve = (ent) => {
    const pts = []
    for (let i = 0; i <= 200; i += 1) {
      const t = (TMAX * i) / 200
      const cmd = i === 0 ? 'M' : 'L'
      pts.push(cmd + sx(t).toFixed(1) + ',' + sy(infoRate(N, GAMMA, t, ent)).toFixed(1))
    }
    return pts.join(' ')
  }
  const tg = optimalRunTime(N, GAMMA, true)
  const tp = optimalRunTime(N, GAMMA, false)
  const err = bestFrequencyError(N, GAMMA, 1, true)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits N</span>
          <input type="range" min="2" max="20" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of qubits N" aria-valuetext={String(N)} />
          <b>{N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Information per second against run time for N ${N}. GHZ peaks at ${(tg * 1000).toFixed(1)} milliseconds, separate qubits at ${(tp * 1000).toFixed(0)} milliseconds, at the same height.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 10} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(peak)} x2={W - PAD} y2={sy(peak)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(peak) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">same peak N/(2eγ)</text>
        <path d={curve(false)} fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="5 3" />
        <path d={curve(true)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(tg)} cy={sy(peak)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={sx(tp)} cy={sy(peak)} r="3.5" fill="var(--text-muted)" />
        {[0, 0.05, 0.1].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{Math.round(t * 1000)}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">run time t (ms); solid GHZ, dashed separate</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Best run: GHZ <b>{(tg * 1000).toFixed(1)} ms</b>, separate <b>{(tp * 1000).toFixed(0)} ms</b></span>
        <span>δω after 1 s, either way: <b>{err.toFixed(3)} rad/s</b></span>
      </p>
      <SettledReadout text={`N ${N}: GHZ runs best at ${(tg * 1000).toFixed(1)} milliseconds, separate qubits at ${(tp * 1000).toFixed(0)}. Both reach ${err.toFixed(3)} radians per second after one second.`} />
    </div>
  )
}
