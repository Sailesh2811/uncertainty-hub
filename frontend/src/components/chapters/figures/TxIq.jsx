/**
 * The I-Q plane shared by the constellation figure and TransmitterLab: axes,
 * the ideal points, optionally their Gray labels, and received points.
 * Points are in units where the average symbol energy is 1.
 */
export default function TxIq({ points, labels = false, received = [], size = 200, span = 1.6, ariaLabel }) {
  const c = size / 2
  const k = (size / 2 - 12) / span
  const x = (v) => c + v * k
  const y = (v) => c - v * k
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: '16rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={ariaLabel}>
      <line x1={8} y1={c} x2={size - 8} y2={c} stroke="var(--border-strong)" />
      <line x1={c} y1={8} x2={c} y2={size - 8} stroke="var(--border-strong)" />
      <text x={size - 8} y={c - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">I</text>
      <text x={c + 4} y={14} fontSize="8" fill="var(--text-secondary)">Q</text>
      {received.map((r, i) => (
        <circle key={`r${i}`} cx={x(r.I)} cy={y(r.Q)} r="1.4"
          fill={r.wrong ? 'none' : 'var(--ch-accent)'} fillOpacity="0.45"
          stroke={r.wrong ? 'var(--text-primary)' : 'none'} strokeWidth="0.8" />
      ))}
      {points.map((p) => (
        <g key={p.bits}>
          <circle cx={x(p.I)} cy={y(p.Q)} r="2.6" fill="var(--text-primary)" />
          {labels && <text x={x(p.I)} y={y(p.Q) - 4} fontSize="6" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{p.bits}</text>}
        </g>
      ))}
    </svg>
  )
}
