import { vertices } from '../../../lib/optimisation/linear.js'
import { svgStyle } from './deShared.js'

/**
 * A two-variable LP drawn on the plane: each constraint's boundary line,
 * the feasible region shaded (clipped to the window `box`), its corner
 * points, and optionally an iso-objective line c·x = isoZ, a highlighted
 * point and a path of points (the corners the simplex method visits).
 * Shared by the Linear Programming figures and the SimplexLab.
 */

const W = 260
const H = 220
const PAD = { l: 28, r: 10, t: 10, b: 24 }

export default function LpPlot({ lp, box, isoZ = null, mark = null, path = null, show = null, label, rem = 20 }) {
  const [X, Y] = box
  const sx = (x) => PAD.l + ((W - PAD.l - PAD.r) * x) / X
  const sy = (y) => H - PAD.b - ((H - PAD.t - PAD.b) * y) / Y
  const rows = lp.A.map((a, i) => ({ a, b: lp.b[i], on: show ? show[i] : true }))
  const shown = { ...lp, A: rows.filter((r) => r.on).map((r) => r.a), b: rows.filter((r) => r.on).map((r) => r.b), rel: lp.rel.filter((_, i) => rows[i].on) }
  const region = vertices(shown, box)
  const corners = vertices(shown).filter((p) => p.x.valueOf() <= X && p.y.valueOf() <= Y)

  // A line a1 x + a2 y = b, clipped to the window, as two end points.
  const segment = (a1, a2, b) => {
    const pts = []
    if (a2 !== 0) {
      for (const x of [0, X]) { const y = (b - a1 * x) / a2; if (y >= 0 && y <= Y) pts.push([x, y]) }
    }
    if (a1 !== 0) {
      for (const y of [0, Y]) { const x = (b - a2 * y) / a1; if (x >= 0 && x <= X) pts.push([x, y]) }
    }
    return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null
  }

  const iso = isoZ != null ? segment(lp.c[0], lp.c[1], isoZ) : null
  const ticksX = Array.from({ length: X + 1 }, (_, i) => i).filter((i) => X <= 8 || i % 2 === 0)
  const ticksY = Array.from({ length: Y + 1 }, (_, i) => i).filter((i) => Y <= 8 || i % 2 === 0)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(rem)} role="img" aria-label={label}>
      {region.length > 2 && (
        <polygon points={region.map((p) => `${sx(p.x.valueOf())},${sy(p.y.valueOf())}`).join(' ')}
          fill="var(--ch-accent)" fillOpacity="0.14" stroke="none" />
      )}
      <line x1={sx(0)} y1={sy(0)} x2={sx(X)} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(Y)} stroke="var(--border-strong)" />
      {ticksX.map((t) => <text key={`x${t}`} x={sx(t)} y={sy(0) + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      {ticksY.map((t) => <text key={`y${t}`} x={sx(0) - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>)}
      <text x={sx(X)} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x1</text>
      <text x={sx(0) + 3} y={PAD.t + 7} fontSize="8" fill="var(--text-secondary)">x2</text>
      {rows.map((r, i) => {
        if (!r.on) return null
        const seg = segment(r.a[0], r.a[1], r.b)
        if (!seg) return null
        return (
          <g key={i}>
            <line x1={sx(seg[0][0])} y1={sy(seg[0][1])} x2={sx(seg[1][0])} y2={sy(seg[1][1])} stroke="var(--text-secondary)" strokeWidth="1" />
            <text x={sx(seg[1][0]) - 3} y={sy(seg[1][1]) + (seg[1][1] >= Y - 0.01 ? 9 : -3)} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">{i + 1}</text>
          </g>
        )
      })}
      {iso && (
        <line x1={sx(iso[0][0])} y1={sy(iso[0][1])} x2={sx(iso[1][0])} y2={sy(iso[1][1])}
          stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="5 3" />
      )}
      {path && path.length > 1 && (
        <polyline points={path.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
      )}
      {corners.map((p) => (
        <circle key={`${p.x},${p.y}`} cx={sx(p.x.valueOf())} cy={sy(p.y.valueOf())} r="2.8" fill="var(--surface-code)" stroke="var(--text-primary)" />
      ))}
      {path && path.map(([x, y], k) => (
        <circle key={`p${k}`} cx={sx(x)} cy={sy(y)} r="2.4" fill="var(--text-primary)" />
      ))}
      {mark && (
        <circle cx={sx(mark[0])} cy={sy(mark[1])} r="5" fill="var(--ch-accent)" stroke="var(--text-primary)" strokeWidth="1" />
      )}
    </svg>
  )
}
