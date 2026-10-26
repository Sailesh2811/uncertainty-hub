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

export default function BlochDisc({ points = [], axes = [], segments = [], label, small = false }) {
  return (
    <svg className={`fig-dm-disc${small ? ' is-small' : ''}`} viewBox="0 0 200 200" role="img" aria-label={label}>
      <circle cx={C} cy={C} r={R} fill="var(--surface-soft)" stroke="var(--border)" />
      <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
      <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
      <text x={C + 4} y="14" fontSize="10" fill="var(--text-muted)">z</text>
      <text x="186" y={C - 4} fontSize="10" fill="var(--text-muted)">x</text>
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
      {points.map((p, i) => (
        <g key={`p${i}`}>
          <circle cx={px(p.r)} cy={pz(p.r)} r="4.5" fill={p.hollow ? 'var(--surface-soft)' : 'var(--ch-accent)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
          {p.label && <text x={px(p.r) + 7} y={pz(p.r) - 6} fontSize="10" fill="var(--text-secondary)">{p.label}</text>}
        </g>
      ))}
    </svg>
  )
}
