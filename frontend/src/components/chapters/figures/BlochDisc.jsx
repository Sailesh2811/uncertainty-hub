/**
 * The x-z slice of the Bloch ball, shared by the Quantum Information Theory
 * figures that compare two or more states.
 *
 * `points` are { r: {x, y, z}, label, hollow }, drawn as dots (the y
 * component is ignored: every figure that uses this disc keeps its states in
 * the x-z plane). `axes` are unit vectors drawn as dashed lines through the
 * centre, each with a label at its + end. `segments` join two points.
 */

const C = 100
const R = 78

const px = (r) => C + R * r.x
const pz = (r) => C - R * r.z

// A point label tries four corners around its dot and takes the first that
// clears every axis and tick label: a state on the rim sits exactly where the
// axis through it prints its name, and the two used to overprint.
const CORNERS = [
  { dx: 7, dy: -6, anchor: 'start' },
  { dx: -7, dy: -6, anchor: 'end' },
  { dx: 7, dy: 14, anchor: 'start' },
  { dx: -7, dy: 14, anchor: 'end' },
]

// Labels are boxes [centre x, centre y, half width], 10px type at about 6px a
// character.
const halfWidth = (text) => 3 * String(text).length + 3

function labelSpot(x, y, text, taken) {
  const hw = halfWidth(text)
  const clear = (c) => {
    const lx = x + c.dx + (c.anchor === 'end' ? -hw : hw)
    const ly = y + c.dy - 3
    return taken.every(([tx, ty, thw]) => Math.abs(lx - tx) > hw + thw || Math.abs(ly - ty) > 11)
  }
  return CORNERS.find(clear) || CORNERS[0]
}

export default function BlochDisc({ points = [], axes = [], segments = [], label, small = false }) {
  const axisLabels = axes.map((a) => [C + (R + 12) * a.n.x, C - (R + 12) * a.n.z, halfWidth(a.label)])
  // The z and x tick names give way to an axis label printed on top of them.
  const ticks = [{ t: 'z', x: C + 4, y: 14, box: [C + 7, 11, 6] }, { t: 'x', x: 186, y: C - 4, box: [189, C - 7, 6] }]
    .filter(({ box: [bx, by] }) => axisLabels.every(([ax, ay, ahw]) => Math.abs(ax - bx) > ahw + 6 || Math.abs(ay - by) > 11))
  const taken = [...ticks.map((k) => k.box), ...axisLabels]
  return (
    <svg className={`fig-dm-disc${small ? ' is-small' : ''}`} viewBox="0 0 200 200" role="img" aria-label={label}>
      <circle cx={C} cy={C} r={R} fill="var(--surface-soft)" stroke="var(--border)" />
      <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
      <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
      {ticks.map((k) => <text key={k.t} x={k.x} y={k.y} fontSize="10" fill="var(--text-muted)">{k.t}</text>)}
      {axes.map((a, i) => (
        <g key={`a${i}`}>
          <line x1={C - (R + 8) * a.n.x} y1={C + (R + 8) * a.n.z} x2={C + (R + 8) * a.n.x} y2={C - (R + 8) * a.n.z}
            stroke={a.strong ? 'var(--signal)' : 'var(--text-muted)'} strokeWidth="1.5" strokeDasharray="5 4" />
          <text x={C + (R + 12) * a.n.x} y={C - (R + 12) * a.n.z + 3} fontSize="10" textAnchor="middle"
            fill={a.strong ? 'var(--signal)' : 'var(--text-muted)'}>{a.label}</text>
        </g>
      ))}
      {segments.map(([a, b], i) => (
        <line key={`s${i}`} x1={px(a)} y1={pz(a)} x2={px(b)} y2={pz(b)} stroke="var(--ch-accent)" strokeWidth="2" />
      ))}
      {points.map((p, i) => {
        const x = px(p.r)
        const y = pz(p.r)
        const spot = labelSpot(x, y, p.label || '', taken)
        return (
          <g key={`p${i}`}>
            <circle cx={x} cy={y} r="4.5" fill={p.hollow ? 'var(--surface-soft)' : 'var(--ch-accent)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
            {p.label && <text x={x + spot.dx} y={y + spot.dy} textAnchor={spot.anchor} fontSize="10" fill="var(--text-secondary)">{p.label}</text>}
          </g>
        )
      })}
    </svg>
  )
}
