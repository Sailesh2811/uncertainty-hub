import { useState } from 'react'
import { lossyPoint, DI_ETA_THRESHOLD } from '../../../lib/quantum/e91.js'
import { DETECTION_THRESHOLD } from '../../../lib/quantum/bellInequality.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - detector efficiency and the device-independent rate.
 *
 * A perfect Φ+, each detector clicking with probability η, a silent detector
 * answering +1 (the model of bellInequality.js). Then S = 2√2 η² + 2(1 − η)²
 * and the key error is Q = η(1 − η). The curve is the DI rate from those two
 * numbers. Two marks: η = 0.828, where S passes 2, and η = 0.923, where the
 * rate passes 0. Between them the test violates and still gives no key.
 */

const W = 280
const H = 160
const PAD = 30
const E0 = 0.8
const sx = (eta) => PAD + ((W - 2 * PAD) * (eta - E0)) / (1 - E0)
const sy = (r) => H - PAD - (H - 2 * PAD) * r
const pts = Array.from({ length: 81 }, (_, i) => {
  const eta = E0 + ((1 - E0) * i) / 80
  return `${sx(eta).toFixed(1)},${sy(lossyPoint(1, eta).rate).toFixed(1)}`
}).join(' ')

export default function E91Detectors() {
  const [eta, setEta] = useState(0.95)
  const { S, Q, rate } = lossyPoint(1, eta)
  const verdict = rate > 0 ? 'Violates and gives key.' : S > 2 ? 'Violates, but no key.' : 'No violation.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Detector η</span>
          <input type="range" min="0.8" max="1" step="0.005" value={eta} onChange={(e) => setEta(Number(e.target.value))}
            aria-label="Detector efficiency eta" aria-valuetext={eta.toFixed(3)} />
          <b>{eta.toFixed(3)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 340, display: 'block', margin: '0 auto' }}
        aria-label={`At detector efficiency ${eta.toFixed(3)}, S is ${S.toFixed(3)}, Q is ${(100 * Q).toFixed(1)}% and the rate is ${rate.toFixed(3)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(1)} stroke="var(--border)" />
        <rect x={sx(DETECTION_THRESHOLD)} y={sy(1)} width={sx(DI_ETA_THRESHOLD) - sx(DETECTION_THRESHOLD)} height={sy(0) - sy(1)} fill="var(--surface-soft)" />
        {[[DETECTION_THRESHOLD, 'S = 2'], [DI_ETA_THRESHOLD, 'rate 0']].map(([e, t]) => (
          <g key={t}>
            <line x1={sx(e)} y1={sy(0)} x2={sx(e)} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="2 3" />
            <text x={sx(e)} y={sy(1) - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t} at {e.toFixed(3)}</text>
          </g>
        ))}
        <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {[0.8, 0.9, 1].map((t) => (
          <text key={t} x={sx(t)} y={sy(0) + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t.toFixed(1)}</text>
        ))}
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">detector efficiency η</text>
        <circle cx={sx(eta)} cy={sy(rate)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>S = <b>{S.toFixed(3)}</b></span>
        <span>Q = <b>{(100 * Q).toFixed(1)}%</b></span>
        <span>DI rate: <b>{rate.toFixed(3)}</b></span>
        <span>{verdict}</span>
      </p>
      <SettledReadout text={`Detectors ${eta.toFixed(3)}: S ${S.toFixed(3)}, Q ${(100 * Q).toFixed(1)}%, rate ${rate.toFixed(3)}. ${verdict}`} />
    </div>
  )
}
