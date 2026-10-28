import { useState } from 'react'
import { budgetedError, optimalWait } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the best wait for a fixed total time.
 *
 * T2* = 2 µs, C0 = 0.5, one second in total. Each shot takes τ + t_dead, so a
 * longer wait means fewer shots but more phase per shot, until the contrast
 * C0 exp(−(τ/T2*)²) runs out. The curve is δB against τ; the dot is the
 * optimum from optimalWait, exactly half of T2* with no dead time.
 */

const W = 300
const H = 160
const PAD = 32
const T2 = 2e-6
const TAU_MAX = 4e-6
const Y_MAX = 80 // nT
const sx = (t) => PAD + ((W - 2 * PAD) * t) / TAU_MAX
const sy = (nt) => H - PAD - ((H - 2 * PAD) * Math.min(nt, Y_MAX)) / Y_MAX

export default function RamseyBestTime() {
  const [deadUs, setDead] = useState(0)
  const dead = deadUs * 1e-6
  const err = (t) => budgetedError({ tauS: t, t2StarS: T2, c0: 0.5, totalS: 1, deadS: dead }).fieldError * 1e9
  const taus = Array.from({ length: 160 }, (_, i) => 0.1e-6 + ((TAU_MAX - 0.1e-6) * i) / 159)
  const best = optimalWait(T2, dead)
  const bestErr = err(best)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Dead time per shot</span>
          <input type="range" min="0" max="10" step="0.5" value={deadUs} onChange={(e) => setDead(Number(e.target.value))}
            aria-label="Dead time per shot in microseconds" aria-valuetext={`${deadUs} microseconds`} />
          <b>{deadUs.toFixed(1)} µs</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Field error against wait. The best wait is ${(best * 1e6).toFixed(2)} microseconds, giving ${bestErr.toFixed(1)} nanotesla.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 1, 2, 3, 4].map((t) => (
          <text key={t} x={sx(t * 1e-6)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t} µs</text>
        ))}
        {[0, 40, 80].map((v) => (
          <text key={v} x={PAD - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={6} y={PAD - 10} fontSize="9" fill="var(--text-secondary)">δB (nT)</text>
        <line x1={sx(T2)} y1={PAD} x2={sx(T2)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(T2) + 3} y={PAD + 8} fontSize="9" fill="var(--text-muted)">T2*</text>
        <polyline points={taus.map((t) => `${sx(t)},${sy(err(t))}`).join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(best)} cy={sy(bestErr)} r="4.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Best wait: <b>{(best * 1e6).toFixed(3)} µs</b> = <b>{(best / T2).toFixed(3)}</b> T2*</span>
        <span>δB there: <b>{bestErr.toFixed(1)} nT</b> in 1 s</span>
      </p>
      <SettledReadout text={`Dead time ${deadUs} microseconds: best wait ${(best * 1e6).toFixed(3)} microseconds, field error ${bestErr.toFixed(1)} nanotesla.`} />
    </div>
  )
}
