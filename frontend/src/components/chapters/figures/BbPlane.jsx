import { EXAMPLE, polygon2D, integerPoints } from '../../../lib/optimisation/integer.js'
import { svgStyle } from './deShared.js'
import { plane } from './bbShared.js'

/**
 * The plane of the running example: axes with whole-number ticks, the LP
 * polygon (shaded), every whole-number point inside it (grey dots), and
 * optionally a sub-region (`region`, a polygon drawn over the first) and
 * extra rows (`cuts`, drawn as lines). `children(p)` draws on top.
 */
const p0 = plane()
const ALL = integerPoints().pts

export default function BbPlane({ p = p0, extra = [], region = null, cuts = [], rem = 18, label, children }) {
  const { W, H, sx, sy, win } = p
  const poly = polygon2D(EXAMPLE, extra)
  const toPts = (pts) => pts.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')
  const xs = Array.from({ length: win.x1 - win.x0 + 1 }, (_, i) => win.x0 + i)
  const ys = Array.from({ length: win.y1 - win.y0 + 1 }, (_, i) => win.y0 + i)
  // A line a·x = b across the window, clipped to it.
  const line = (a, b) => {
    const pts = []
    if (Math.abs(a[1]) > 1e-12) for (const x of [win.x0, win.x1]) pts.push([x, (b - a[0] * x) / a[1]])
    if (Math.abs(a[0]) > 1e-12) for (const y of [win.y0, win.y1]) pts.push([(b - a[1] * y) / a[0], y])
    const inside = pts.filter(([x, y]) => x >= win.x0 - 1e-9 && x <= win.x1 + 1e-9 && y >= win.y0 - 1e-9 && y <= win.y1 + 1e-9)
    return inside.length >= 2 ? inside.slice(0, 2) : null
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(rem)} role="img" aria-label={label}>
      <line x1={sx(win.x0)} y1={sy(0)} x2={sx(win.x1)} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={sx(0)} y1={sy(win.y0)} x2={sx(0)} y2={sy(win.y1)} stroke="var(--border-strong)" />
      {xs.map((x) => <text key={`x${x}`} x={sx(x)} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{x}</text>)}
      {ys.slice(1).map((y) => <text key={`y${y}`} x={sx(0) - 6} y={sy(y) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{y}</text>)}
      <text x={sx(win.x1)} y={sy(0) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">x</text>
      <text x={sx(0) + 4} y={sy(win.y1) + 8} fontSize="8" fill="var(--text-muted)">y</text>
      {poly.length >= 3 && <polygon points={toPts(poly)} fill="var(--ch-accent)" fillOpacity="0.12" stroke="var(--ch-accent)" strokeOpacity="0.55" />}
      {region && region.length >= 3 && <polygon points={toPts(region)} fill="var(--ch-accent)" fillOpacity="0.22" stroke="var(--ch-accent)" strokeWidth="1.5" />}
      {cuts.map((c, i) => {
        const l = line(c.a, c.b)
        return l ? <line key={i} x1={sx(l[0][0])} y1={sy(l[0][1])} x2={sx(l[1][0])} y2={sy(l[1][1])} stroke="var(--text-primary)" strokeDasharray="4 2" strokeWidth="1.3" /> : null
      })}
      {ALL.map(({ p: q }) => <circle key={q.join()} cx={sx(q[0])} cy={sy(q[1])} r="2" fill="var(--text-muted)" />)}
      {children && children(p)}
    </svg>
  )
}
