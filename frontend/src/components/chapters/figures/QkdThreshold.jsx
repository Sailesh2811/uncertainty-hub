import { useState } from 'react'
import { secretFraction, predictedQber, ABORT_QBER, INFO_CROSSING } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - noise, Eve and the secret fraction.
 *
 * Set the channel noise p and the fraction f Eve intercepts. The total error
 * rate is Q = e + p − 2ep with e = f/4 (two flips on one bit cancel), which is
 * close to p + f/4 when both are small. The curve is the secret fraction
 * 1 − 2h(Q) of Shor and Preskill (2000); it reaches zero at 11.0%, before the
 * 14.6% where the individual attack draws level with Bob.
 */

const W = 300
const H = 170
const PAD = 32
const QMAX = 0.2
const sx = (q) => PAD + ((W - 2 * PAD) * q) / QMAX
const sy = (r) => H - PAD - (H - 2 * PAD) * r

export default function QkdThreshold() {
  const [noise, setNoise] = useState(0.02)
  const [f, setF] = useState(0)
  const Q = predictedQber(f, noise)
  const r = secretFraction(Q)
  const pts = []
  for (let i = 0; i <= 80; i++) pts.push(`${sx((QMAX * i) / 80)},${sy(secretFraction((QMAX * i) / 80))}`)
  const verdict = Q > ABORT_QBER ? 'Abort: no secret key.' : 'Keep, and shorten.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Noise p</span>
          <input type="range" min="0" max="0.1" step="0.01" value={noise} onChange={(e) => setNoise(Number(e.target.value))}
            aria-label="Noise p" aria-valuetext={noise.toFixed(2)} />
          <b>{noise.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Eve intercepts f</span>
          <input type="range" min="0" max="1" step="0.05" value={f} onChange={(e) => setF(Number(e.target.value))}
            aria-label="Eve intercepts f" aria-valuetext={f.toFixed(2)} />
          <b>{f.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Error rate ${(100 * Q).toFixed(1)} percent, secret fraction ${r.toFixed(3)}. The fraction reaches zero at 11.0 percent.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.05, 0.1, 0.15, 0.2].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{`${Math.round(t * 100)}%`}</text>
        ))}
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">error rate Q</text>
        <line x1={sx(ABORT_QBER)} y1={PAD} x2={sx(ABORT_QBER)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sx(ABORT_QBER)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">11.0%</text>
        <line x1={sx(INFO_CROSSING)} y1={PAD} x2={sx(INFO_CROSSING)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(INFO_CROSSING)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">14.6%</text>
        <polyline points={pts.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {Q <= QMAX && <circle cx={sx(Q)} cy={sy(r)} r="5" fill="var(--signal)" />}
      </svg>

      <p className="fig-dm-readout">
        <span>Q = <b>{(100 * Q).toFixed(1)}%</b></span>
        <span>1 − 2h(Q) = <b>{r.toFixed(3)}</b></span>
        <span>{verdict}</span>
      </p>
      <SettledReadout text={`Noise ${noise.toFixed(2)}, Eve ${f.toFixed(2)}: error rate ${(100 * Q).toFixed(1)} percent, secret fraction ${r.toFixed(3)}. ${verdict}`} />
    </div>
  )
}
