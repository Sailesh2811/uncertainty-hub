/**
 * The plane drawing shared by the unitary and eigenvector figures of the
 * Matrices and Operators chapter: axes, the unit circle, optionally the
 * image of the circle under a matrix, dashed lines along given directions,
 * and arrows. Coordinates are maths coordinates (y up), scaled so the unit
 * circle has radius `unit` pixels.
 */
const SIZE = 220
const MID = SIZE / 2

export default function MatPlane({ unit = 50, image = null, lines = [], arrows = [], label }) {
  const px = ([x, y]) => [MID + unit * x, MID - unit * y]
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${px(p).map((n) => n.toFixed(1)).join(' ')}`).join(' ') + ' Z'
  const circle = Array.from({ length: 73 }, (_, k) => [Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36)])
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label} style={{ maxWidth: '15rem', display: 'block', margin: '0 auto' }}>
      <line x1="0" y1={MID} x2={SIZE} y2={MID} stroke="var(--border)" />
      <line x1={MID} y1="0" x2={MID} y2={SIZE} stroke="var(--border)" />
      <path d={path(circle)} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
      {image && <path d={path(circle.map(image))} fill="color-mix(in srgb, var(--ch-accent) 10%, transparent)" stroke="var(--ch-accent)" strokeWidth="1.5" />}
      {lines.map(([x, y], i) => {
        const [x1, y1] = px([-3 * x, -3 * y])
        const [x2, y2] = px([3 * x, 3 * y])
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-muted)" strokeDasharray="5 4" />
      })}
      {arrows.map(({ to, color, name }) => {
        const [x, y] = px(to)
        return (
          <g key={name}>
            <line x1={MID} y1={MID} x2={x} y2={y} stroke={color} strokeWidth="2.2" />
            <circle cx={x} cy={y} r="3.5" fill={color} />
            <text x={x + (to[0] >= 0 ? 5 : -5)} y={y - 4} fontSize="11" textAnchor={to[0] >= 0 ? 'start' : 'end'} fill={color}>{name}</text>
          </g>
        )
      })}
    </svg>
  )
}
