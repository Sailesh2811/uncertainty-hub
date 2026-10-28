import { useState } from 'react'
import { detectedChsh, DETECTION_THRESHOLD } from '../../../lib/quantum/bellInequality.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the detection loophole.
 *
 * Each detector clicks with efficiency η. A run where a detector stays
 * silent cannot be thrown away without opening a loophole, so here the
 * silent side answers +1 and the run is counted. The curve is the S that
 * results from a perfect Bell pair at the CHSH angles, η² · 2√2 + 2(1 − η)².
 * It beats 2 only for η above 2/(1 + √2) ≈ 0.828.
 */

const W = 280
const H = 150
const PAD = 30
const sx = (e) => PAD + ((W - 2 * PAD) * (e - 0.5)) / 0.5
const sy = (s) => H - PAD - ((H - 2 * PAD) * (s - 1.5)) / 1.5

export default function BellDetection() {
  const [eta, setEta] = useState(0.9)
  const S = detectedChsh(eta)
  const pts = Array.from({ length: 51 }, (_, i) => 0.5 + i / 100).map((e) => `${sx(e)},${sy(detectedChsh(e))}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Efficiency η</span>
          <input type="range" min="0.5" max="1" step="0.01" value={eta} onChange={(e) => setEta(Number(e.target.value))}
            aria-label="Detector efficiency eta" aria-valuetext={eta.toFixed(2)} />
          <b>{eta.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`S against detector efficiency. At ${eta.toFixed(2)}, S is ${S.toFixed(3)}. The local limit is crossed at 0.828.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(2)} x2={W - PAD} y2={sy(2)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={PAD + 4} y={sy(2) - 4} fontSize="9" fill="var(--text-muted)">local limit 2</text>
        <line x1={sx(DETECTION_THRESHOLD)} y1={PAD} x2={sx(DETECTION_THRESHOLD)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(DETECTION_THRESHOLD)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0.828</text>
        {[0.5, 0.75, 1].map((e) => (
          <text key={e} x={sx(e)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{e}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">detector efficiency η</text>
        <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(eta)} cy={sy(S)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>S seen: <b>{S.toFixed(3)}</b></span>
        <span>{S > 2 + 1e-9 ? 'Still a violation.' : 'No violation: a local model could fake these counts.'}</span>
      </p>
      <SettledReadout text={`Efficiency ${eta.toFixed(2)}: S is ${S.toFixed(3)}.`} />
    </div>
  )
}
