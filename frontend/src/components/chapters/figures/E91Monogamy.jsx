import { useState } from 'react'
import { monogamyBound, TSIRELSON } from '../../../lib/quantum/e91.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - monogamy of CHSH violations.
 *
 * S_AB on the horizontal axis, S_AC on the vertical. Toner and Verstraete
 * (2006) showed S_AB² + S_AC² ≤ 8, the quarter circle of radius 2√2. The
 * dashed lines are the local limit 2 on each axis. Drag S_AB: the dot sits
 * on the circle at the most S_AC can be, and it falls below 2 as soon as
 * S_AB passes 2.
 */

const W = 220
const PAD = 30
const MAX = 3
const sc = (s) => PAD + ((W - 2 * PAD) * s) / MAX
const sy = (s) => W - sc(s)

export default function E91Monogamy() {
  const [sab, setSab] = useState(2.5)
  const sac = monogamyBound(sab)
  const arc = Array.from({ length: 41 }, (_, i) => {
    const t = (Math.PI / 2) * (i / 40)
    return `${sc(TSIRELSON * Math.cos(t)).toFixed(1)},${sy(TSIRELSON * Math.sin(t)).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>S between A and B</span>
          <input type="range" min="0" max={TSIRELSON.toFixed(3)} step="0.01" value={sab} onChange={(e) => setSab(Number(e.target.value))}
            aria-label="S between Alice and Bob" aria-valuetext={sab.toFixed(2)} />
          <b>{sab.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${W}`} className="fig-qc-curve" role="img" style={{ maxWidth: 260, display: 'block', margin: '0 auto' }}
        aria-label={`S between A and B is ${sab.toFixed(2)}, so S between A and C is at most ${sac.toFixed(2)}.`}>
        <polygon points={`${sc(0)},${sy(0)} ${arc}`} fill="var(--surface-soft)" stroke="none" />
        <polyline points={arc} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sc(0)} y1={sy(0)} x2={sc(MAX)} y2={sy(0)} stroke="var(--border)" />
        <line x1={sc(0)} y1={sy(0)} x2={sc(0)} y2={sy(MAX)} stroke="var(--border)" />
        <line x1={sc(2)} y1={sy(0)} x2={sc(2)} y2={sy(MAX)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <line x1={sc(0)} y1={sy(2)} x2={sc(MAX)} y2={sy(2)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sc(2)} y={sy(0) + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">2</text>
        <text x={sc(0) - 4} y={sy(2) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">2</text>
        <text x={sc(TSIRELSON)} y={sy(0) + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">2√2</text>
        <text x={W / 2} y={W - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">S between A and B</text>
        <text x={10} y={W / 2} fontSize="10" textAnchor="middle" fill="var(--text-secondary)" transform={`rotate(-90 10 ${W / 2})`}>S between A and C</text>
        <line x1={sc(sab)} y1={sy(0)} x2={sc(sab)} y2={sy(sac)} stroke="var(--ch-accent)" strokeDasharray="2 2" />
        <circle cx={sc(sab)} cy={sy(sac)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Largest S between A and C: <b>{sac.toFixed(2)}</b></span>
        <span>{sab > 2 ? 'Eve cannot violate with Alice.' : 'Both pairs could still be within the local limit.'}</span>
      </p>
      <SettledReadout text={`With S ${sab.toFixed(2)} between Alice and Bob, the most between Alice and Eve is ${sac.toFixed(2)}.`} />
    </div>
  )
}
