/**
 * Drawing helpers shared by the Vectors and Kets figures: a grid and an
 * arrow with its own head (computed, not a <marker>, so two figures on a page
 * never share an id). The plane itself is ketPlaneScale.js.
 */

export function Arrow({ p, from = [0, 0], to, color = 'var(--ch-accent)', width = 2, dash, head = 7, label, labelDx = 6, labelDy = -6 }) {
  const x1 = p.x(from[0])
  const y1 = p.y(from[1])
  const x2 = p.x(to[0])
  const y2 = p.y(to[1])
  const len = Math.hypot(x2 - x1, y2 - y1)
  if (len < 1) return null
  const ux = (x2 - x1) / len
  const uy = (y2 - y1) / len
  const h = Math.min(head, len * 0.6)
  const bx = x2 - ux * h
  const by = y2 - uy * h
  const pts = `${x2},${y2} ${bx - uy * h * 0.45},${by + ux * h * 0.45} ${bx + uy * h * 0.45},${by - ux * h * 0.45}`
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <polygon points={pts} fill={color} />
      {label && (
        <text x={x2 + labelDx} y={y2 + labelDy} fontSize="10" fill={color} fontFamily="var(--font-mono)">{label}</text>
      )}
    </g>
  )
}

export function Grid({ p, span, axes = true }) {
  const ticks = []
  for (let k = -span; k <= span; k += 1) ticks.push(k)
  return (
    <g>
      {ticks.map((k) => (
        <g key={k}>
          <line x1={p.x(k)} y1={p.y(-span)} x2={p.x(k)} y2={p.y(span)} stroke="var(--border)" strokeWidth="0.5" />
          <line x1={p.x(-span)} y1={p.y(k)} x2={p.x(span)} y2={p.y(k)} stroke="var(--border)" strokeWidth="0.5" />
        </g>
      ))}
      {axes && (
        <g>
          <line x1={p.x(-span)} y1={p.y(0)} x2={p.x(span)} y2={p.y(0)} stroke="var(--border-strong)" />
          <line x1={p.x(0)} y1={p.y(-span)} x2={p.x(0)} y2={p.y(span)} stroke="var(--border-strong)" />
        </g>
      )}
    </g>
  )
}
