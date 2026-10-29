import { benchSummary, zText } from '../../../lib/lab/quantumExperiments.js'
import { svgStyle } from './exShared.js'

/**
 * Fig. - five results against their accepted values.
 *
 * One row per bench, from the default run of each (seed 1). The dot is the
 * result's distance from the accepted value in standard errors, z. The dark
 * band is |z| ≤ 1, where about 68% of honest runs land; the light band is
 * |z| ≤ 2, about 95%.
 */

const W = 300
const ROW = 22
const L = 132
const R = W - 12
const zx = (z) => L + ((R - L) * (Math.max(-3, Math.min(3, z)) + 3)) / 6

export default function ExVerdicts() {
  const rows = benchSummary(1)
  const Hh = 24 + rows.length * ROW
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(24)} role="img"
      aria-label={`Five results in standard errors from the accepted value: ${rows.map((r) => `${r.name} ${zText(r.z)}`).join('; ')}.`}>
      <rect x={zx(-2)} y={6} width={zx(2) - zx(-2)} height={rows.length * ROW} fill="var(--ch-accent)" opacity="0.08" />
      <rect x={zx(-1)} y={6} width={zx(1) - zx(-1)} height={rows.length * ROW} fill="var(--ch-accent)" opacity="0.14" />
      <line x1={zx(0)} y1={6} x2={zx(0)} y2={6 + rows.length * ROW} stroke="var(--border-strong)" />
      {rows.map((r, i) => (
        <g key={r.key}>
          <text x={L - 6} y={6 + i * ROW + 14} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">{r.name}</text>
          <circle cx={zx(r.z)} cy={6 + i * ROW + 11} r="3.4" fill="var(--signal)" />
          <text x={zx(r.z) + 6} y={6 + i * ROW + 14} fontSize="7.5" fill="var(--text-muted)">{zText(r.z)}</text>
        </g>
      ))}
      {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
        <text key={t} x={zx(t)} y={Hh - 4} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
      ))}
    </svg>
  )
}
