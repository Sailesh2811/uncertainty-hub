import { useMemo, useState } from 'react'
import { estimatorStats, ramseyFisher, simulateMle } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the maximum likelihood estimator against the Cramér-Rao bound.
 *
 * Log axes: N from 4 to 1000 shots, and the variance of φ̂ times N F, so the
 * bound 1/(N F) is the flat line at 1. The curve is the exact variance of the
 * MLE (summed over every count); the dots are 300 seeded experiments at each
 * N. At small N the ratio sits above 1 (clipping and bias); by N = 1000 it is
 * within a fraction of a percent of 1.
 */

const W = 300
const H = 170
const PAD = 32
const NS = [4, 6, 10, 15, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000]
const DOTS = [10, 30, 100, 300, 1000]
const lx = (N) => PAD + (W - 2 * PAD) * (Math.log10(N / 4) / Math.log10(250))
const sy = (r) => H - PAD - (H - 2 * PAD) * ((Math.min(2, r) - 0.5) / 1.5)

export default function LimCramerRao() {
  const [C, setC] = useState(0.9)
  const [phiDeg, setPhiDeg] = useState(60)
  const phi = (phiDeg * Math.PI) / 180
  const F = ramseyFisher(C, phi)
  const curve = useMemo(() => NS.map((N) => ({ N, r: estimatorStats(N, C, phi).variance * N * F })), [C, phi, F])
  const dots = useMemo(() => DOTS.map((N) => ({ N, r: simulateMle({ N, C, phi, M: 300, seed: 3 }).variance * N * F })), [C, phi, F])
  const at = (N) => curve.find((c) => c.N === N).r

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Contrast C</span>
          <input type="range" min="0.5" max="1" step="0.05" value={C} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Contrast C" aria-valuetext={C.toFixed(2)} />
          <b>{C.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>True phase φ</span>
          <input type="range" min="30" max="150" step="5" value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))}
            aria-label="True phase phi" aria-valuetext={`${phiDeg} degrees`} />
          <b>{phiDeg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Variance of the estimate divided by the Cramér-Rao bound, against shots. At 10 shots ${at(10).toFixed(2)}, at 1000 shots ${at(1000).toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(1)} x2={W - PAD} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(1) + 12} fontSize="9" textAnchor="end" fill="var(--text-muted)">bound: 1/(N F)</text>
        {[0.5, 1, 1.5, 2].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        {[4, 10, 100, 1000].map((t) => (
          <text key={t} x={lx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">shots N (log scale)</text>
        <polyline points={curve.map((c) => `${lx(c.N).toFixed(1)},${sy(c.r).toFixed(1)}`).join(' ')}
          fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {dots.map((d) => (
          <circle key={d.N} cx={lx(d.N)} cy={sy(d.r)} r="3.5" fill="none" stroke="var(--signal)" strokeWidth="1.5" />
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Var × N F at N = 10: <b>{at(10).toFixed(3)}</b></span>
        <span>at 100: <b>{at(100).toFixed(3)}</b></span>
        <span>at 1000: <b>{at(1000).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Contrast ${C.toFixed(2)}, phase ${phiDeg} degrees: variance over the bound is ${at(10).toFixed(3)} at 10 shots, ${at(100).toFixed(3)} at 100 and ${at(1000).toFixed(3)} at 1000.`} />
    </div>
  )
}
