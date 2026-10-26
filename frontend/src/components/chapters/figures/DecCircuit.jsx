/**
 * A small circuit drawing for the gate decomposition figures and lab.
 *
 * One column per gate, in the order applied, qubit 0 on top. A CNOT is a dot
 * on the control and ⊕ on the target; every other gate is a box with its
 * label. `tone(gate)` may return 'accent' or 'signal' to pick a gate out
 * (the T gates of a Toffoli, say); everything else is drawn plain.
 */

const LABEL = { Tdg: 'T†', Sdg: 'S†', SX: 'sx' }

function gateLabel(g) {
  if (g.label) return g.label
  if (g.g === 'u') return 'U'
  return LABEL[g.g] || g.g
}

export default function DecCircuit({ n, gates, tone = () => null, maxWidth = 520, title, step = 34 }) {
  const top = 18
  const rowH = 32
  const left = 34
  const W = left + gates.length * step + 16
  const H = top + (n - 1) * rowH + 22
  const y = (q) => top + q * rowH
  const colX = (i) => left + i * step + step / 2

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}
      style={{ width: '100%', maxWidth, display: 'block', marginInline: 'auto' }}>
      {Array.from({ length: n }, (_, q) => (
        <g key={q}>
          <text x={4} y={y(q) + 4} fontSize="10" fontFamily="var(--font-mono)" fill="var(--text-muted)">q{q}</text>
          <line x1={left - 6} y1={y(q)} x2={W - 8} y2={y(q)} stroke="var(--border-strong)" />
        </g>
      ))}
      {gates.map((g, i) => {
        const x = colX(i)
        const t = tone(g, i)
        const stroke = t === 'signal' ? 'var(--signal)' : t === 'accent' ? 'var(--ch-accent)' : 'var(--text-secondary)'
        if (g.g === 'cx') {
          return (
            <g key={i}>
              <line x1={x} y1={y(g.c)} x2={x} y2={y(g.t)} stroke={stroke} strokeWidth="1.5" />
              <circle cx={x} cy={y(g.c)} r="3.6" fill={stroke} />
              <circle cx={x} cy={y(g.t)} r="8" fill="var(--sheet)" stroke={stroke} strokeWidth="1.5" />
              <line x1={x - 8} y1={y(g.t)} x2={x + 8} y2={y(g.t)} stroke={stroke} strokeWidth="1.5" />
              <line x1={x} y1={y(g.t) - 8} x2={x} y2={y(g.t) + 8} stroke={stroke} strokeWidth="1.5" />
            </g>
          )
        }
        const label = gateLabel(g)
        const w = Math.max(22, label.length * 6.4 + 8)
        return (
          <g key={i}>
            <rect x={x - w / 2} y={y(g.q) - 11} width={w} height="22" rx="3"
              fill={t ? (t === 'signal' ? 'var(--signal-soft)' : 'var(--surface-soft)') : 'var(--sheet)'} stroke={stroke} strokeWidth={t ? 1.6 : 1} />
            <text x={x} y={y(g.q) + 4} fontSize="10" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">{label}</text>
          </g>
        )
      })}
    </svg>
  )
}
