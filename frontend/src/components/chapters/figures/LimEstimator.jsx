import { useState } from 'react'
import { estimatorStats, ramseyFisher } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the exact distribution of an estimate.
 *
 * N Ramsey shots at contrast C = 1 and true phase φ. The count k of +
 * outcomes is binomial, and each k gives one estimate φ̂ = arccos(2k/N − 1).
 * The bars are the probability of each estimate, summed exactly over k, so
 * the mean, bias, variance and mean squared error read below are exact, not
 * sampled. The chapter's worked example (N = 4, φ = 60°) is pinned in the
 * chapter test.
 */

const W = 300
const H = 160
const PAD = 28
const sx = (phi) => PAD + (W - 2 * PAD) * (phi / Math.PI)
const deg = (r) => (r * 180) / Math.PI

export default function LimEstimator() {
  const [N, setN] = useState(4)
  const [phiDeg, setPhiDeg] = useState(60)
  const phi = (phiDeg * Math.PI) / 180
  const s = estimatorStats(N, 1, phi)
  const top = Math.max(...s.pmf)
  const sy = (p) => H - PAD - (H - 2 * PAD) * (p / top)
  const crb = 1 / (N * ramseyFisher(1, phi))
  const bw = Math.max(2, Math.min(14, (W - 2 * PAD) / (N + 1) - 1))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Shots N</span>
          <input type="range" min="2" max="40" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Shots N" aria-valuetext={`${N} shots`} />
          <b>{N}</b>
        </label>
        <label className="fig-dm-slider">
          <span>True phase φ</span>
          <input type="range" min="5" max="175" step="5" value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))}
            aria-label="True phase phi" aria-valuetext={`${phiDeg} degrees`} />
          <b>{phiDeg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Distribution of the estimate for ${N} shots at phase ${phiDeg} degrees. Mean ${deg(s.mean).toFixed(1)} degrees.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        {s.values.map((v, k) => (
          <rect key={k} x={sx(v) - bw / 2} y={sy(s.pmf[k])} width={bw} height={H - PAD - sy(s.pmf[k])}
            fill="var(--ch-accent)" opacity="0.75" />
        ))}
        <line x1={sx(phi)} y1={PAD - 6} x2={sx(phi)} y2={H - PAD} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <text x={sx(phi)} y={PAD - 10} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">true φ</text>
        <line x1={sx(s.mean)} y1={PAD + 4} x2={sx(s.mean)} y2={H - PAD} stroke="var(--signal)" strokeWidth="2" />
        <text x={sx(s.mean)} y={PAD} fontSize="9" textAnchor="middle" fill="var(--signal)">mean</text>
        {[0, 45, 90, 135, 180].map((t) => (
          <text key={t} x={sx((t * Math.PI) / 180)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}°</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">estimate φ̂</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Bias: <b>{s.bias.toFixed(3)}</b> rad</span>
        <span>Variance: <b>{s.variance.toFixed(3)}</b> rad²</span>
        <span>MSE: <b>{s.mse.toFixed(3)}</b> rad²</span>
        <span>1/(N F): <b>{crb.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${N} shots at ${phiDeg} degrees: bias ${s.bias.toFixed(3)} radians, variance ${s.variance.toFixed(3)}, mean squared error ${s.mse.toFixed(3)}.`} />
    </div>
  )
}
