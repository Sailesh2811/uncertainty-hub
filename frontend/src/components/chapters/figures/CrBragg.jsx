import { useState } from 'react'
import { MATERIALS, STRUCTURE_NAMES, CU_KALPHA, powderPattern, visibleLines, MAX_TWO_THETA } from '../../../lib/solid/crystal.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { fix } from './crShared.js'

/**
 * Fig. - a powder diffraction pattern with copper Kα X-rays (λ = 1.5406 Å).
 * Each solid line is a family of planes that reflects, at 2θ from Bragg's
 * law; its height is a simplified intensity. Short dashed marks show where
 * a simple cubic lattice of the same size would have a line that this
 * structure is missing.
 */

const OPTIONS = ['copper', 'iron', 'silicon', 'polonium'].map((k) => ({ value: k, label: MATERIALS[k].label }))
const W = 320
const H = 150
const X0 = 10
const X1 = MAX_TWO_THETA
const sx = (t) => 24 + ((W - 34) * (t - X0)) / (X1 - X0)
const base = H - 26
const sy = (I) => base - (base - 18) * (I / 100)

export default function CrBragg() {
  const [key, setKey] = useState('copper')
  const m = MATERIALS[key]
  const lines = visibleLines(m.structure, m.a, CU_KALPHA)
  const missing = powderPattern(m.structure, m.a, CU_KALPHA).filter((x) => !x.allowed && x.theta !== null && x.twoTheta <= X1)
  const first = lines[0]

  return (
    <div className="fig-dm-panel">
      <Chips label="Crystal" options={OPTIONS} value={key} onChange={setKey} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`${m.label}, ${STRUCTURE_NAMES[m.structure]}: ${lines.length} lines, the first ${first.label} at 2θ ${fix(first.twoTheta)} degrees.`}>
        <line x1={sx(X0)} y1={base} x2={sx(X1)} y2={base} stroke="var(--border-strong)" />
        {[20, 40, 60, 80, 100, 120, 140].map((t) => (
          <g key={t}>
            <line x1={sx(t)} y1={base} x2={sx(t)} y2={base + 3} stroke="var(--border-strong)" />
            <text x={sx(t)} y={base + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}°</text>
          </g>
        ))}
        <text x={sx(X1)} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-muted)">2θ</text>
        {missing.map((x) => (
          <line key={x.label} x1={sx(x.twoTheta)} y1={base} x2={sx(x.twoTheta)} y2={base - 10} stroke="var(--text-muted)" strokeDasharray="2 2" />
        ))}
        {lines.map((x) => (
          <g key={x.label}>
            <line x1={sx(x.twoTheta)} y1={base} x2={sx(x.twoTheta)} y2={sy(Math.max(x.I, 2))} stroke="var(--signal)" strokeWidth="2" />
            {x.I > 8 && <text x={sx(x.twoTheta)} y={sy(x.I) - 3} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{x.label}</text>}
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Structure: <b>{STRUCTURE_NAMES[m.structure]}, a = {m.a} Å</b></span>
        <span>First line: <b>{first.label} at {fix(first.twoTheta)}°</b></span>
        <span>Lines below 150°: <b>{lines.length}</b></span>
      </p>
      <SettledReadout text={`${m.label}: first line ${first.label} at ${fix(first.twoTheta)} degrees, ${lines.length} lines.`} />
    </div>
  )
}
