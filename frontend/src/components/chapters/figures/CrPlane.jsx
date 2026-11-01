import { svgStyle } from './deShared.js'

/**
 * A square window on a 2D lattice, for the Crystal Structure figures and
 * CrystalLab: dots for lattice points, filled polygons for cells and zones,
 * arrows for vectors, and a hook to draw anything else on top. World
 * coordinates run from −R to R on both axes, y up.
 */

const W = 200

export default function CrPlane({ R, points = [], polygons = [], vectors = [], label, rem = 15, children, title }) {
  const k = (W / 2 - 12) / R
  const sx = (x) => W / 2 + x * k
  const sy = (y) => W / 2 - y * k
  const top = title ? 14 : 0
  return (
    <svg viewBox={`0 ${-top} ${W} ${W + top}`} style={svgStyle(rem)} role="img" aria-label={label}>
      {title && <text x={W / 2} y={-3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{title}</text>}
      <rect x="0" y="0" width={W} height={W} fill="var(--surface-soft)" stroke="var(--border)" />
      <line x1={sx(-R)} y1={sy(0)} x2={sx(R)} y2={sy(0)} stroke="var(--border)" strokeWidth="0.5" />
      <line x1={sx(0)} y1={sy(-R)} x2={sx(0)} y2={sy(R)} stroke="var(--border)" strokeWidth="0.5" />
      {polygons.map((pg, i) => (
        <polygon key={i} points={pg.pts.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')}
          fill={pg.fill ?? 'var(--ch-accent)'} fillOpacity={pg.opacity ?? 0.18} stroke={pg.stroke ?? 'var(--ch-accent)'}
          strokeWidth={pg.width ?? 1.2} strokeDasharray={pg.dash} />
      ))}
      {points.filter((p) => Math.abs(p[0]) <= R && Math.abs(p[1]) <= R).map((p, i) => (
        <circle key={i} cx={sx(p[0])} cy={sy(p[1])} r={p[2] ?? 2.6} fill={p[3] ?? 'var(--text-primary)'} />
      ))}
      {vectors.map((v, i) => {
        const [x0, y0] = v.from ?? [0, 0]
        const [x1, y1] = v.to
        const ang = Math.atan2(sy(y1) - sy(y0), sx(x1) - sx(x0))
        const hx = sx(x1) - 6 * Math.cos(ang)
        const hy = sy(y1) - 6 * Math.sin(ang)
        const nx = 3 * Math.sin(ang)
        const ny = -3 * Math.cos(ang)
        return (
          <g key={i}>
            <line x1={sx(x0)} y1={sy(y0)} x2={hx} y2={hy} stroke={v.colour ?? 'var(--ch-accent)'} strokeWidth="1.6" />
            <polygon points={`${sx(x1)},${sy(y1)} ${hx + nx},${hy + ny} ${hx - nx},${hy - ny}`} fill={v.colour ?? 'var(--ch-accent)'} />
            {v.label && <text x={sx(x1) + 4} y={sy(y1) - 4} fontSize="9" fill={v.colour ?? 'var(--ch-accent)'}>{v.label}</text>}
          </g>
        )
      })}
      {children && children(sx, sy, k)}
    </svg>
  )
}
