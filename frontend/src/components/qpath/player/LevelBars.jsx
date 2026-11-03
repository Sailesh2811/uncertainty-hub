// Upward bars from one baseline, for chances or scores that are never
// negative: items { key, value, label?, state?: 'best' | 'measured' | 'dim' }.
// The best bar is outlined, never coloured; a measured one takes --signal.
// With `onSelect` every column is a button (tap the lowest bar).

export default function LevelBars({ items, max = null, format = (v) => String(v), label = 'Levels', onSelect = null, height = 120, unit = '' }) {
  const top = max ?? Math.max(...items.map((it) => it.value), 1e-9)
  const wide = items.length > 8
  const said = items.map((it) => `${it.label ?? it.key} ${format(it.value)}${unit}`).join(', ')
  const Col = ({ it, children }) =>
    onSelect ? (
      <button type="button" className={`qpc-levels-col${it.state ? ` is-${it.state}` : ''}`} onClick={() => onSelect(it.key)} aria-label={`${it.label ?? it.key}: ${format(it.value)}${unit}`}>
        {children}
      </button>
    ) : (
      <span className={`qpc-levels-col${it.state ? ` is-${it.state}` : ''}`}>{children}</span>
    )
  return (
    <div className={`qpc-levels${wide ? ' is-wide' : ''}`} role={onSelect ? 'group' : 'img'} aria-label={`${label}: ${said}`}>
      <div className="qpc-levels-plot" style={{ height }}>
        {items.map((it) => (
          <Col key={it.key} it={it}>
            <span className="qpc-levels-bar" style={{ height: `${Math.max(0, Math.min(1, it.value / top)) * 100}%` }} />
          </Col>
        ))}
      </div>
      <div className="qpc-levels-labels" aria-hidden="true">
        {items.map((it) => (
          <span key={it.key} className="qpc-levels-col">
            <span className="qpc-levels-key">{it.label ?? it.key}</span>
            <span className="qpc-levels-value">{format(it.value)}{unit}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
