import { useState } from 'react'
import { linkObservables, singlePhoton, multiPhoton, formatSci } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - which detections can be trusted.
 *
 * Top bar: every detection, the gain Q_μ. Middle: the part that came from
 * single-photon pulses, Q1 = Y1 μ e^−μ, which the decoy method measures.
 * Bottom: what the no-decoy (GLLP) analysis may keep, Q_μ − P(n ≥ 2), because
 * it must assume every multi-photon pulse was detected. GYS parameters.
 */

const W = 300
const H = 130
const LEFT = 104
const BAR = 18

export default function KpDecoy() {
  const [L, setL] = useState(25)
  const [mu, setMu] = useState(0.5)
  const { Q } = linkObservables(L, mu)
  const { Q1 } = singlePhoton(L, mu)
  const safe = Math.max(0, Q - multiPhoton(mu))
  const rows = [
    { label: 'All detections', v: Q, fill: 'var(--border-strong)' },
    { label: 'Single photons', v: Q1, fill: 'var(--ch-accent)' },
    { label: 'Safe, no decoys', v: safe, fill: 'var(--signal)' },
  ]
  const span = W - LEFT - 12

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Distance</span>
          <input type="range" min="0" max="150" step="5" value={L} onChange={(e) => setL(Number(e.target.value))}
            aria-label="Distance in km" aria-valuetext={`${L} km`} />
          <b>{L} km</b>
        </label>
        <label className="fig-dm-slider">
          <span>Mean μ</span>
          <input type="range" min="0.05" max="1" step="0.05" value={mu} onChange={(e) => setMu(Number(e.target.value))}
            aria-label="Mean photon number mu" aria-valuetext={mu.toFixed(2)} />
          <b>{mu.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`At ${L} km and mu ${mu.toFixed(2)}: detections ${formatSci(Q)}, of which ${(100 * Q1 / Q).toFixed(0)} percent from single photons; without decoys ${(100 * safe / Q).toFixed(0)} percent can be trusted.`}>
        {rows.map((r, i) => {
          const y = 14 + i * 36
          const w = (span * r.v) / Q
          return (
            <g key={r.label}>
              <text x={LEFT - 8} y={y + BAR / 2 + 4} fontSize="10" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
              <rect x={LEFT} y={y} width={span} height={BAR} fill="var(--surface-soft)" stroke="var(--border)" />
              <rect x={LEFT} y={y} width={Math.max(0, w)} height={BAR} fill={r.fill} />
              <text x={LEFT + 4} y={y + BAR + 11} fontSize="9" fill="var(--text-muted)">{(100 * r.v / Q).toFixed(1)}% of detections</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Q<sub>μ</sub> = <b>{formatSci(Q)}</b></span>
        <span>Q<sub>1</sub> = <b>{formatSci(Q1)}</b></span>
        <span>P(n ≥ 2) = <b>{formatSci(multiPhoton(mu))}</b></span>
      </p>
      <SettledReadout text={`At ${L} kilometres and mu ${mu.toFixed(2)}, ${(100 * Q1 / Q).toFixed(0)} percent of detections came from single photons; without decoys only ${(100 * safe / Q).toFixed(0)} percent can be trusted.`} />
    </div>
  )
}
