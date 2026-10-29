import { useState } from 'react'
import { mixedTrialEnergy, rad } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - why a trial energy can never fall below the ground energy.
 *
 * The trial state is cos θ|0⟩ + sin θ|2⟩ of the plain oscillator. Its
 * weights cos²θ and sin²θ sit as bars at the energies ½ and 5/2. The
 * average ⟨H⟩, the triangle, is the balance point of the bars: a weighted
 * average of energies that are all at least ½, so it is at least ½.
 */

const W = 280
const H = 150
const PAD = 34
const E_MAX = 3
const sx = (e) => PAD + ((W - 2 * PAD) * e) / E_MAX
const BASE = H - 40
const BAR = 80

export default function AmMixture() {
  const [t, setT] = useState(30)
  const c2 = Math.cos(rad(t)) ** 2
  const s2 = 1 - c2
  const avg = mixedTrialEnergy(rad(t))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="90" step="5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Mixing angle theta" aria-valuetext={`${t} degrees`} />
          <b>{t}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Theta ${t} degrees: weights ${c2.toFixed(2)} on energy one half and ${s2.toFixed(2)} on five halves; the average energy is ${avg.toFixed(2)}.`}>
        <line x1={PAD} y1={BASE} x2={W - PAD} y2={BASE} stroke="var(--border-strong)" />
        {[0, 0.5, 1, 1.5, 2, 2.5, 3].map((e) => (
          <text key={e} x={sx(e)} y={BASE + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{e}</text>
        ))}
        <text x={W - PAD} y={BASE + 24} fontSize="8" textAnchor="end" fill="var(--text-secondary)">energy</text>
        <rect x={sx(0.5) - 11} y={BASE - BAR * c2} width="22" height={BAR * c2} fill="var(--ch-accent)" opacity="0.85" />
        <rect x={sx(2.5) - 11} y={BASE - BAR * s2} width="22" height={BAR * s2} fill="var(--ch-accent)" opacity="0.85" />
        <text x={sx(0.5)} y={BASE - BAR * c2 - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩ {c2.toFixed(2)}</text>
        <text x={sx(2.5)} y={BASE - BAR * s2 - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|2⟩ {s2.toFixed(2)}</text>
        <line x1={sx(0.5)} y1={14} x2={sx(0.5)} y2={BASE} stroke="var(--signal)" strokeDasharray="3 3" />
        <text x={sx(0.5) + 3} y={20} fontSize="8" fill="var(--signal)">E0 = 0.5</text>
        <path d={`M ${sx(avg)} ${BASE} l -6 10 l 12 0 z`} fill="var(--text-primary)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Weight on |0⟩: <b>{c2.toFixed(2)}</b></span>
        <span>⟨H⟩: <b>{avg.toFixed(2)}</b></span>
        <span>Above E0 by: <b>{(avg - 0.5).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`Theta ${t} degrees: average energy ${avg.toFixed(2)}, at least the ground energy 0.5.`} />
    </div>
  )
}
