/**
 * A Bloch sphere sketch for the cluster-state figures and the ClusterStateLab:
 * an oblique drawing of the sphere with x toward the reader, y to the right
 * and z up. `points` are { r: {x, y, z}, label, hollow }. Not a figure on its
 * own.
 */

const C = 100
const R = 70
// Oblique projection: x points down and to the left, toward the reader.
const sx = (r) => C + R * (0.94 * r.y - 0.36 * r.x)
const sy = (r) => C - R * (0.94 * r.z - 0.26 * r.x)

const equator = Array.from({ length: 49 }, (_, i) => {
  const t = (i / 48) * 2 * Math.PI
  const r = { x: Math.cos(t), y: Math.sin(t), z: 0 }
  return `${sx(r)},${sy(r)}`
}).join(' ')

const AXES = [
  { r: { x: 1, y: 0, z: 0 }, t: 'x' },
  { r: { x: 0, y: 1, z: 0 }, t: 'y' },
  { r: { x: 0, y: 0, z: 1 }, t: 'z' },
]

// How many earlier labelled points sit within a few units of point i.
function stackIndex(points, i) {
  const p = points[i]
  return points.slice(0, i).filter((q) => q.label && Math.hypot(sx(q.r) - sx(p.r), sy(q.r) - sy(p.r)) < 8).length
}

export default function MbqcBlochSketch({ points = [], label, maxWidth = 220 }) {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={label}
      style={{ display: 'block', width: '100%', maxWidth, margin: '0 auto' }}>
      <circle cx={C} cy={C} r={R} fill="var(--surface-soft)" stroke="var(--border)" />
      <polyline points={equator} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
      {AXES.map((a) => (
        <g key={a.t}>
          <line x1={C} y1={C} x2={sx(a.r)} y2={sy(a.r)} stroke="var(--text-muted)" strokeWidth="1" />
          <text x={sx({ x: a.r.x * 1.22, y: a.r.y * 1.18, z: a.r.z * 1.16 })} y={sy({ x: a.r.x * 1.22, y: a.r.y * 1.18, z: a.r.z * 1.16 }) + 4}
            fontSize="10" textAnchor="middle" fill="var(--text-muted)">{a.t}</text>
        </g>
      ))}
      {points.map((p, i) => (
        <g key={i}>
          {!p.hollow && <line x1={C} y1={C} x2={sx(p.r)} y2={sy(p.r)} stroke="var(--ch-accent)" strokeWidth="2" />}
          <circle cx={sx(p.r)} cy={sy(p.r)} r={p.hollow ? 7 : 4.5}
            fill={p.hollow ? 'none' : 'var(--ch-accent)'} stroke={p.hollow ? 'var(--signal)' : 'var(--ch-accent)'} strokeWidth="2" />
          {p.label && (
            // Points that coincide (the usual case: output on its prediction)
            // stack their labels instead of printing one over the other, and
            // a label right of centre is anchored at its end so it stays in
            // the viewBox.
            <text x={sx(p.r) + (sx(p.r) > C ? -9 : 9)} y={sy(p.r) - 7 + 12 * stackIndex(points, i)}
              textAnchor={sx(p.r) > C ? 'end' : 'start'} fontSize="10" fill="var(--text-secondary)">{p.label}</text>
          )}
        </g>
      ))}
    </svg>
  )
}
