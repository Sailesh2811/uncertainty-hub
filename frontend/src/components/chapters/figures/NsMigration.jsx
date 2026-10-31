import { useState } from 'react'
import { migrationPlan } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - Mosca's inequality over an inventory. Each system is a bar of x
 * (how long it must stay protected) followed by y (how long it takes to
 * migrate). The vertical line is z, the years until a quantum computer that
 * breaks today's public keys. A bar that crosses the line is already late.
 * z is a slider because nobody knows it; the systems are illustrative.
 */

const W = 320
const ROW = 17
const L = 132
const R = 10
const MAX = 35

export default function NsMigration() {
  const [z, setZ] = useState(15)
  const plan = migrationPlan(z)
  const H = 18 + plan.length * ROW + 16
  const sx = (y) => L + ((W - L - R) * y) / MAX
  const late = plan.filter((s) => s.late)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Years to a quantum computer z" value={z} min={5} max={30} step={1} onChange={setZ} aria="Years to a quantum computer z" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`At z = ${z}, ${late.length} of ${plan.length} systems are already late: ${late.map((s) => s.name).join(', ') || 'none'}.`}>
        {[0, 10, 20, 30].map((y) => (
          <text key={y} x={sx(y)} y={H - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{y}</text>
        ))}
        {plan.map((s, i) => {
          const y = 14 + i * ROW
          return (
            <g key={s.id}>
              <text x={L - 4} y={y + 10} fontSize="7.5" textAnchor="end" fill={s.late ? 'var(--text-primary)' : 'var(--text-secondary)'}>{s.name}</text>
              <rect x={L} y={y + 2} width={sx(s.x) - L} height={ROW - 6} fill="var(--ch-accent)" opacity="0.85" />
              <rect x={sx(s.x)} y={y + 2} width={sx(s.x + s.y) - sx(s.x)} height={ROW - 6} fill="var(--text-secondary)" opacity="0.6" />
            </g>
          )
        })}
        <line x1={sx(z)} y1={8} x2={sx(z)} y2={H - 14} stroke="var(--text-primary)" strokeWidth="1.5" />
        <text x={sx(z) + 3} y={10} fontSize="8" fill="var(--text-primary)">z = {z}</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Accent: x, years protected</span>
        <span>Grey: y, years to migrate</span>
        <span>Already late: <b>{late.length}</b> of {plan.length}</span>
      </p>
    </div>
  )
}
