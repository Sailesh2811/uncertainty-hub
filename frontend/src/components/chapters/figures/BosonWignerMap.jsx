/**
 * A Wigner function drawn as a grid of cells: positive values in the chapter
 * accent, negative values in --text-secondary (grey in both themes, the
 * convention phase_space_and_tomography uses), opacity proportional to |W|
 * against a fixed scale of 1/π (the largest value any state can reach), so
 * two maps can be compared by eye. Not a figure on its own: the cat and GKP
 * figures and the lab draw through it.
 */
export const W_SCALE = 1 / Math.PI

export default function BosonWignerMap({ grid, size = 220, label, marks = [] }) {
  const { xs, ps, W } = grid
  const L = xs[xs.length - 1]
  const pad = 22
  const plot = size - pad - 6
  const cell = plot / xs.length
  const sx = (x) => pad + ((x + L) / (2 * L)) * plot
  const sy = (p) => 6 + ((L - p) / (2 * L)) * plot
  const cells = []
  for (let q = 0; q < ps.length; q += 1) {
    for (let i = 0; i < xs.length; i += 1) {
      const w = W[q][i]
      const o = Math.min(1, Math.abs(w) / W_SCALE)
      if (o < 0.02) continue
      cells.push(
        <rect
          key={`${q}-${i}`}
          x={pad + i * cell}
          y={6 + (ps.length - 1 - q) * cell}
          width={cell + 0.3}
          height={cell + 0.3}
          fill={w > 0 ? 'var(--ch-accent)' : 'var(--text-secondary)'}
          fillOpacity={o}
        />,
      )
    }
  }
  const ticks = [-Math.floor(L), 0, Math.floor(L)]
  return (
    <svg viewBox={`0 0 ${size} ${size + 14}`} role="img" aria-label={label}
      style={{ maxWidth: '18rem', width: '100%', display: 'block', marginInline: 'auto' }}>
      <rect x={pad} y={6} width={plot} height={plot} fill="none" stroke="var(--border)" />
      {cells}
      <line x1={sx(0)} y1={6} x2={sx(0)} y2={6 + plot} stroke="var(--border-strong)" strokeWidth="0.5" />
      <line x1={pad} y1={sy(0)} x2={pad + plot} y2={sy(0)} stroke="var(--border-strong)" strokeWidth="0.5" />
      {marks.map((m) => (
        <line key={m} x1={sx(m)} y1={6 + plot} x2={sx(m)} y2={6 + plot + 4} stroke="var(--text-muted)" />
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <text x={sx(t)} y={6 + plot + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
          <text x={pad - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
        </g>
      ))}
      <text x={pad + plot} y={6 + plot + 12} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x</text>
      <text x={pad - 4} y={14} fontSize="8" textAnchor="end" fill="var(--text-secondary)">p</text>
    </svg>
  )
}
