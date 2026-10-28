import { planeScale } from './cxPlaneUtils.js'

/**
 * The drawing kit shared by the Complex Numbers figures and ComplexLab: a
 * square complex plane of half-width R, an arrow from the origin (or from any
 * point, for tip-to-tail sums), and a pointer drag that reports the point
 * under the cursor in plane coordinates.
 *
 * Every figure keeps its own sliders too, so nothing here is reachable only by
 * pointer.
 */

/** Axes, a unit-spaced grid and the labels Re and Im. */
export function CxAxes({ R, unitCircle = false, ticks = true }) {
  const { x, y, u } = planeScale(R)
  const grid = []
  if (ticks) {
    for (let k = -Math.floor(R); k <= Math.floor(R); k += 1) {
      if (k === 0) continue
      grid.push(
        <line key={`v${k}`} x1={x(k)} y1={y(R)} x2={x(k)} y2={y(-R)} stroke="var(--border)" strokeWidth="0.6" />,
        <line key={`h${k}`} x1={x(-R)} y1={y(k)} x2={x(R)} y2={y(k)} stroke="var(--border)" strokeWidth="0.6" />,
      )
    }
  }
  return (
    <g>
      {grid}
      <line x1={x(-R)} y1={y(0)} x2={x(R)} y2={y(0)} stroke="var(--border-strong)" />
      <line x1={x(0)} y1={y(R)} x2={x(0)} y2={y(-R)} stroke="var(--border-strong)" />
      <text x={x(R) - 2} y={y(0) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">Re</text>
      <text x={x(0) + 4} y={y(R) + 9} fontSize="9" fill="var(--text-muted)">Im</text>
      {ticks && R <= 4 && [1, -1].map((k) => (
        <g key={k}>
          <text x={x(k)} y={y(0) + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k < 0 ? '−1' : '1'}</text>
          <text x={x(0) - 4} y={y(k) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{k < 0 ? '−i' : 'i'}</text>
        </g>
      ))}
      {unitCircle && <circle cx={x(0)} cy={y(0)} r={u} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />}
    </g>
  )
}

/** An arrow from `from` to `to`, both complex numbers, drawn in plane `R`. */
export function CxArrow({ R, from = { re: 0, im: 0 }, to, color = 'var(--ch-accent)', width = 2, dashed = false, label, dot = false }) {
  const { x, y } = planeScale(R)
  const x1 = x(from.re)
  const y1 = y(from.im)
  const x2 = x(to.re)
  const y2 = y(to.im)
  const len = Math.hypot(x2 - x1, y2 - y1)
  let head = null
  if (len > 4) {
    const ux = (x2 - x1) / len
    const uy = (y2 - y1) / len
    const h = Math.min(8, len * 0.5)
    const bx = x2 - ux * h
    const by = y2 - uy * h
    head = <polygon points={`${x2},${y2} ${bx - uy * h * 0.45},${by + ux * h * 0.45} ${bx + uy * h * 0.45},${by - ux * h * 0.45}`} fill={color} />
  }
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeDasharray={dashed ? '4 3' : undefined} />
      {head}
      {dot && <circle cx={x2} cy={y2} r="5" fill={color} />}
      {label && <text x={x2 + 6} y={y2 - 6} fontSize="10" fill={color} fontFamily="var(--font-mono)">{label}</text>}
    </g>
  )
}
