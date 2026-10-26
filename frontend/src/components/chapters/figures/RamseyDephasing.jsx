import { useMemo, useState } from 'react'
import { detuningEnsemble, ensembleP1, ensembleContrast, ramseyP1, ramseyPhase } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - T2* as an average over a spread of detunings.
 *
 * Each faint curve is one member of the ensemble: a fringe at its own
 * detuning, drawn from a Gaussian of width σ = 1/(√2 π T2*) around 1 MHz. Each
 * one keeps full contrast. Their average, the bold curve, loses contrast
 * inside the envelope (1 ± exp(−(τ/T2*)²))/2. The readout compares the
 * simulated contrast at τ = T2* (2,000 seeded members) with e^{−1}.
 */

const W = 300
const H = 160
const PAD = 28
const TAU_MAX = 4e-6
const CENTRE = 1e6
const sx = (t) => PAD + ((W - 2 * PAD) * t) / TAU_MAX
const sy = (p) => H - PAD - (H - 2 * PAD) * p

export default function RamseyDephasing() {
  const [t2Us, setT2] = useState(2)
  const t2 = t2Us * 1e-6
  const members = useMemo(() => detuningEnsemble(t2, 2000, 7, CENTRE), [t2])
  const zeroCentred = useMemo(() => detuningEnsemble(t2, 2000, 7, 0), [t2])
  const taus = Array.from({ length: 161 }, (_, i) => (TAU_MAX * i) / 160)
  const line = (f) => taus.map((t) => `${sx(t)},${sy(f(t))}`).join(' ')
  const sim = ensembleContrast(zeroCentred, t2)
  const exact = Math.exp(-1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>T2*</span>
          <input type="range" min="0.5" max="4" step="0.1" value={t2Us} onChange={(e) => setT2(Number(e.target.value))}
            aria-label="T2 star in microseconds" aria-valuetext={`${t2Us} microseconds`} />
          <b>{t2Us.toFixed(1)} µs</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Ensemble fringes with T2 star ${t2Us} microseconds. Simulated contrast at T2 star is ${sim.toFixed(3)}, closed form ${exact.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 1, 2, 3, 4].map((t) => (
          <text key={t} x={sx(t * 1e-6)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t} µs</text>
        ))}
        {[0, 0.5, 1].map((p) => (
          <text key={p} x={PAD - 4} y={sy(p) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{p}</text>
        ))}
        {members.slice(0, 6).map((d) => (
          <polyline key={d} points={line((t) => ramseyP1(ramseyPhase(d, t)))} fill="none" stroke="var(--border-strong)" strokeWidth="0.8" />
        ))}
        <polyline points={line((t) => (1 + Math.exp(-((t / t2) ** 2))) / 2)} fill="none" stroke="var(--signal)" strokeDasharray="4 3" />
        <polyline points={line((t) => (1 - Math.exp(-((t / t2) ** 2))) / 2)} fill="none" stroke="var(--signal)" strokeDasharray="4 3" />
        <polyline points={line((t) => ensembleP1(members, t))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {t2 <= TAU_MAX && <line x1={sx(t2)} y1={PAD} x2={sx(t2)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />}
        {t2 <= TAU_MAX && <text x={sx(t2)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">T2*</text>}
      </svg>

      <p className="fig-dm-readout">
        <span>Simulated contrast at τ = T2*: <b>{sim.toFixed(3)}</b></span>
        <span>Closed form e<sup>−1</sup>: <b>{exact.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`T2 star ${t2Us} microseconds: simulated contrast at T2 star ${sim.toFixed(3)}, closed form ${exact.toFixed(3)}.`} />
    </div>
  )
}
