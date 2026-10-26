/**
 * Plain horizontal bars for the routing figures: a label, a bar scaled to
 * `max`, and the value as text. Unsigned, so no centre line.
 */
export default function RouteBars({ rows, max, label }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  return (
    <div role="list" aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map((r) => (
        <div key={r.key} role="listitem"
          style={{ display: 'grid', gridTemplateColumns: 'minmax(7rem, auto) 1fr minmax(4.5rem, auto)', gap: 10, alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{r.key}</span>
          <span style={{ position: 'relative', height: 10, borderRadius: 3, background: 'var(--meter-track)' }}>
            <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, (r.value / top) * 100)}%`, borderRadius: 3, background: r.muted ? 'var(--border-strong)' : 'var(--accent)' }} />
          </span>
          <b style={{ fontWeight: 500, textAlign: 'right' }}>{r.text ?? r.value}</b>
        </div>
      ))}
    </div>
  )
}
