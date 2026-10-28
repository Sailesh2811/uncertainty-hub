import { adjacency } from '../../../lib/quantum/routing.js'

/**
 * A coupling map drawn as a graph, with a layout on it.
 *
 * Shared by the routing figures and RoutingLab. Each physical qubit is a
 * circle; a qubit holding logical qubit k is filled and labelled qk, an empty
 * one shows its physical number. `swap` outlines the edge of the SWAP being
 * shown, `path` traces a route, `picked` rings selected qubits, and `onPick`
 * makes the circles buttons.
 */
export default function RouteMapSvg({ map, l2p = [], swap = null, path = null, picked = [], onPick = null, label, maxUnit = 40, maxWidth = 560 }) {
  const xs = map.coords.map((c) => c[0])
  const ys = map.coords.map((c) => c[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const spanX = Math.max(...xs) - minX
  const spanY = Math.max(...ys) - minY
  const pad = 16
  const unit = Math.min(maxUnit, spanX ? 520 / spanX : maxUnit)
  const W = spanX * unit + 2 * pad
  const H = spanY * unit + 2 * pad
  const r = Math.min(10, unit * 0.42)
  const at = (p) => [pad + (map.coords[p][0] - minX) * unit, pad + (map.coords[p][1] - minY) * unit]
  const logicalAt = new Map(l2p.map((p, l) => [p, l]))
  const dense = map.edges.length > 3 * map.n
  const onSwap = (a, b) => swap && ((swap[0] === a && swap[1] === b) || (swap[0] === b && swap[1] === a))
  const pathEdges = new Set()
  if (path) for (let i = 0; i + 1 < path.length; i += 1) pathEdges.add([path[i], path[i + 1]].sort((x, y) => x - y).join('-'))
  const adj = adjacency(map)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}
      style={{ width: '100%', maxWidth: Math.min(maxWidth, W * 1.2), display: 'block', margin: '0 auto' }}>
      {map.edges.map(([a, b]) => {
        const [x1, y1] = at(a)
        const [x2, y2] = at(b)
        const hot = onSwap(a, b)
        const onPath = pathEdges.has(`${a}-${b}`)
        return (
          <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={hot || onPath ? 'var(--accent)' : 'var(--border-strong)'}
            strokeWidth={hot ? 4 : onPath ? 2.5 : dense ? 0.4 : 1.5}
            strokeDasharray={onPath && !hot ? '4 3' : undefined}
            opacity={dense && !hot && !onPath ? 0.5 : 1} />
        )
      })}
      {map.coords.map((_, p) => {
        const [x, y] = at(p)
        const l = logicalAt.get(p)
        const filled = l !== undefined
        const ring = picked.includes(p)
        const node = (
          <g key={p}>
            <circle cx={x} cy={y} r={r}
              fill={filled ? 'var(--accent)' : 'var(--surface-soft)'}
              stroke={ring ? 'var(--text-primary)' : filled ? 'var(--accent)' : 'var(--border-strong)'}
              strokeWidth={ring ? 2.5 : 1} />
            <text x={x} y={y + 3} fontSize={filled ? Math.min(9, r) : Math.min(7, r * 0.8)} textAnchor="middle"
              fill={filled ? 'var(--on-accent)' : 'var(--text-muted)'} fontFamily="var(--font-mono)">
              {filled ? `q${l}` : p}
            </text>
          </g>
        )
        if (!onPick) return node
        return (
          <g key={p} role="button" tabIndex={0} style={{ cursor: 'pointer' }}
            aria-label={`Physical qubit ${p}${filled ? `, holding q${l}` : ''}, ${adj[p].length} neighbours`}
            onClick={() => onPick(p)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(p) } }}>
            {node}
          </g>
        )
      })}
    </svg>
  )
}
