import { svgStyle } from './deShared.js'

/**
 * A two-particle probability map for the Identical Particles figures and
 * lab: x1 across, x2 up, the box 0 ≤ x ≤ 1 on both axes, each cell shaded by
 * |ψ(x1, x2)|² relative to the largest value on the map. The dashed line is
 * the diagonal x1 = x2, where the two particles are at the same place.
 *
 * `density(x1, x2)` returns the value, or null when the state does not exist.
 * `marks` are points to circle, [{ x1, x2, label }].
 */

const W = 200
const PAD = 26
const SIDE = W - PAD - 8

export default function IpHeatMap({ density, n = 30, marks = [], label, rem = 15 }) {
  const cells = []
  let max = 0
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const v = density((i + 0.5) / n, (j + 0.5) / n)
      cells.push({ i, j, v })
      if (v != null && v > max) max = v
    }
  }
  const sx = (x) => PAD + SIDE * x
  const sy = (y) => 8 + SIDE * (1 - y)
  const c = SIDE / n
  const empty = max === 0

  return (
    <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(rem)} role="img" aria-label={label}>
      <rect x={sx(0)} y={sy(1)} width={SIDE} height={SIDE} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {!empty && cells.map(({ i, j, v }) => (v > 0 ? (
        <rect key={`${i}-${j}`} x={sx(i / n)} y={sy((j + 1) / n)} width={c + 0.3} height={c + 0.3}
          fill="var(--ch-accent)" fillOpacity={Math.min(1, v / max)} />
      ) : null))}
      <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="var(--text-muted)" strokeDasharray="3 3" />
      {empty && (
        <text x={sx(0.5)} y={sy(0.5)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">no such state</text>
      )}
      {marks.map((m) => (
        <g key={m.label}>
          <circle cx={sx(m.x1)} cy={sy(m.x2)} r="5" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
          <text x={sx(m.x1) + 7} y={sy(m.x2) - 5} fontSize="8" fill="var(--text-primary)">{m.label}</text>
        </g>
      ))}
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <text x={sx(t)} y={sy(0) + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
          <text x={sx(0) - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        </g>
      ))}
      <text x={sx(1)} y={sy(0) + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">
        x<tspan baselineShift="sub" fontSize="6">1</tspan>
      </text>
      <text x={sx(0) - 4} y={sy(1) - 1} fontSize="8" textAnchor="end" fill="var(--text-secondary)">
        x<tspan baselineShift="sub" fontSize="6">2</tspan>
      </text>
    </svg>
  )
}
