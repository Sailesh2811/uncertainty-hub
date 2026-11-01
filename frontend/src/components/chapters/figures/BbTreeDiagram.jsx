import { treeLayout } from '../../../lib/optimisation/integer.js'
import { svgStyle } from './deShared.js'
import { STATUS, num } from './bbShared.js'

/**
 * A branch-and-bound tree as SVG. `nodes` is the record branchAndBound
 * returns; `shown` is how many of them (in solve order) are drawn, so a
 * figure can step through the search. Each node is a small box, styled by
 * status, with its LP value inside when `values` is on; the edge carries the
 * branch it adds. The node solved last among those shown is outlined in ink.
 */
export default function BbTreeDiagram({ nodes, shown = nodes.length, values = true, edgeLabels = true, rem = 22, label }) {
  const visible = nodes.slice(0, shown)
  const { nodes: laid, leaves, depth } = treeLayout(nodes)
  const ids = new Set(visible.map((n) => n.id))
  const last = visible[visible.length - 1]
  const colW = values ? 46 : 22
  const rowH = values ? 44 : 30
  const W = Math.max(120, leaves * colW + 20)
  const H = (depth + 1) * rowH + 14
  const bw = values ? 38 : 14
  const bh = values ? 16 : 12
  const x = (n) => 10 + n.col * colW + colW / 2
  const y = (n) => 10 + n.depth * rowH + bh / 2
  const byId = new Map(laid.map((n) => [n.id, n]))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(rem)} role="img" aria-label={label}>
      {laid.filter((n) => n.parent !== null && ids.has(n.id)).map((n) => {
        const p = byId.get(n.parent)
        return (
          <g key={`e${n.id}`}>
            <line x1={x(p)} y1={y(p) + bh / 2} x2={x(n)} y2={y(n) - bh / 2} stroke="var(--border-strong)" />
            {edgeLabels && (
              <text x={(x(p) + x(n)) / 2 + (x(n) < x(p) ? -3 : 3)} y={(y(p) + y(n)) / 2 + 2} fontSize="7"
                textAnchor={x(n) < x(p) ? 'end' : 'start'} fill="var(--text-muted)">{n.branch}</text>
            )}
          </g>
        )
      })}
      {laid.filter((n) => ids.has(n.id)).map((n) => {
        const s = STATUS[n.status]
        return (
          <g key={n.id}>
            <rect x={x(n) - bw / 2} y={y(n) - bh / 2} width={bw} height={bh} rx="3" fill={s.fill} stroke={last && n.id === last.id ? 'var(--text-primary)' : s.stroke}
              strokeWidth={last && n.id === last.id ? 2 : 1.2} strokeDasharray={s.dash} />
            {values && (
              <text x={x(n)} y={y(n) + 3} fontSize="8" textAnchor="middle" fill={n.status === 'integer' ? 'var(--on-accent)' : 'var(--text-primary)'}>
                {n.z === null ? '·' : num(n.z, 2)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
