import { useState } from 'react'
import { Z, X, realState, readings, expectation, fmt } from '../../../lib/toolkit/matricesAndOperators.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the expectation value is a weighted average of the readings.
 *
 * The state is cos θ|0⟩ + sin θ|1⟩. The observable is Z or X, whose
 * readings are +1 and −1. Each bar stands on its reading and is as tall as
 * the probability of that reading; the marker under the axis is the
 * balance point, Σ λ p, which equals ⟨ψ|A|ψ⟩ computed with the matrix.
 */

const OBS = { Z, X }
const PRESETS = [
  { label: '|0⟩', theta: 0 },
  { label: '|+⟩', theta: 45 },
  { label: '|1⟩', theta: 90 },
  { label: '0.6|0⟩ + 0.8|1⟩', theta: (Math.atan2(0.8, 0.6) * 180) / Math.PI },
]
const W = 260
const HH = 130
const PAD = 30
const sx = (l) => PAD + ((l + 1) / 2) * (W - 2 * PAD)
const BASE = HH - 34
const TALL = 70

export default function MatExpectation() {
  const [obs, setObs] = useState('Z')
  const [theta, setTheta] = useState(PRESETS[3].theta)
  const psi = realState(theta)
  const { rows, mean } = readings(OBS[obs], psi)
  const direct = expectation(OBS[obs], psi).re
  const text = `${obs} on cos ${fmt(theta, 1)}° |0⟩ + sin ${fmt(theta, 1)}° |1⟩: P(+1) = ${fmt(rows[0].p)}, P(−1) = ${fmt(rows[1].p)}, average ${fmt(mean)}.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Observable">
          {Object.keys(OBS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${obs === k ? ' is-on' : ''}`} aria-pressed={obs === k} onClick={() => setObs(k)}>{k}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="State">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className={`fig-dm-chip${Math.abs(theta - p.theta) < 1e-9 ? ' is-on' : ''}`} aria-pressed={Math.abs(theta - p.theta) < 1e-9} onClick={() => setTheta(p.theta)}>{p.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>State angle θ</span>
          <input type="range" min="0" max="180" step="1" value={Math.round(theta)} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="State angle theta" aria-valuetext={`${fmt(theta, 1)} degrees`} />
          <b>{fmt(theta, 1)}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${HH}`} role="img" aria-label={text} style={{ maxWidth: '18rem', display: 'block', margin: '0 auto' }}>
        <line x1={PAD} y1={BASE} x2={W - PAD} y2={BASE} stroke="var(--border-strong)" />
        {[-1, 0, 1].map((l) => (
          <g key={l}>
            <line x1={sx(l)} y1={BASE} x2={sx(l)} y2={BASE + 4} stroke="var(--border-strong)" />
            <text x={sx(l)} y={BASE + 15} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{l > 0 ? '+1' : l < 0 ? '−1' : '0'}</text>
          </g>
        ))}
        {rows.map((r) => (
          <g key={r.value}>
            <rect x={sx(r.value) - 14} y={BASE - TALL * r.p} width="28" height={TALL * r.p} fill="var(--ch-accent)" opacity="0.8" />
            <text x={sx(r.value)} y={BASE - TALL * r.p - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{fmt(r.p, 2)}</text>
          </g>
        ))}
        <path d={`M${sx(mean)} ${BASE + 18} l-6 10 h12 z`} fill="var(--text-primary)" />
        <text x={W / 2} y="10" fontSize="10" textAnchor="middle" fill="var(--text-muted)">reading λ, bar height p</text>
      </svg>

      <p className="fig-dm-readout">
        <span>P(+1) = <b>{fmt(rows[0].p)}</b></span>
        <span>P(−1) = <b>{fmt(rows[1].p)}</b></span>
        <span>Σ λ p = <b>{fmt(mean)}</b></span>
        <span>⟨ψ|{obs}|ψ⟩ = <b>{fmt(direct)}</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
