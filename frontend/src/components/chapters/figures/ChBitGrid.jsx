/**
 * A matrix of bits drawn as cells, for the Code- and Hash-Based Cryptography
 * figures (Ch...). A 1 is a filled accent cell, a 0 an empty one. `mark`
 * (row, col) => true outlines a cell in --signal, the colour for a measured
 * or chosen value; it is never the error colour, because a flipped bit here
 * is the scheme working.
 */
export default function ChBitGrid({ rows, x = 0, y = 0, cell = 12, gap = 2, mark, label }) {
  return (
    <g>
      {label && <text x={x} y={y - 4} fontSize="8" fill="var(--text-secondary)">{label}</text>}
      {rows.map((row, i) => row.map((b, j) => (
        <rect key={`${i}-${j}`} x={x + j * (cell + gap)} y={y + i * (cell + gap)} width={cell} height={cell} rx="1.5"
          fill={b ? 'var(--ch-accent)' : 'var(--surface-soft)'}
          stroke={mark?.(i, j) ? 'var(--signal)' : 'var(--border-strong)'} strokeWidth={mark?.(i, j) ? 2 : 0.6} />
      )))}
    </g>
  )
}
