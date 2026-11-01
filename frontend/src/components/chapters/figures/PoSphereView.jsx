import { STATE_KEYS } from '../../../lib/qcomm/polarisation.js'
import { project, pointOf } from './poShared.js'

/**
 * The sphere: outline, equator, the three axes with the six named states,
 * and up to two marked states (`marks`: [{ p, tone }], tone 'accent' or
 * 'muted') with an arrow from the centre.
 */
export default function PoSphereView({ cx = 80, cy = 78, r = 58, marks = [], label = true }) {
  const eq = Array.from({ length: 73 }, (_, i) => {
    const t = (i / 72) * 2 * Math.PI
    return project([Math.cos(t), Math.sin(t), 0], cx, cy, r)
  })
  const axis = (a, b) => {
    const [x1, y1] = project(a, cx, cy, r)
    const [x2, y2] = project(b, cx, cy, r)
    return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border-strong)" strokeDasharray="2 2" />
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border-strong)" />
      <polyline points={eq.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' ')} fill="none" stroke="var(--border)" />
      {axis([-1, 0, 0], [1, 0, 0])}
      {axis([0, -1, 0], [0, 1, 0])}
      {axis([0, 0, -1], [0, 0, 1])}
      {label && STATE_KEYS.map((k) => {
        const [x, y] = project(pointOf(k), cx, cy, r)
        const dx = k === 'H' ? 5 : k === 'V' ? -5 : 4
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={1.8} fill="var(--text-muted)" />
            <text x={x + dx} y={y + (k === 'R' ? -3 : k === 'L' ? 9 : 3)} fontSize="8"
              textAnchor={k === 'V' ? 'end' : 'start'} fill="var(--text-secondary)">{k}</text>
          </g>
        )
      })}
      {marks.map((m, i) => {
        const [x, y] = project(m.p, cx, cy, r)
        const col = m.tone === 'muted' ? 'var(--text-muted)' : 'var(--ch-accent, var(--accent))'
        return (
          <g key={i}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={col} strokeWidth={m.tone === 'muted' ? 1 : 1.6}
              strokeDasharray={m.tone === 'muted' ? '3 2' : undefined} />
            <circle cx={x} cy={y} r={3.4} fill={col} />
          </g>
        )
      })}
    </g>
  )
}
