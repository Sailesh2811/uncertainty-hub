import { useState } from 'react'

// Horizontal bars on a log scale, one per item, each hidden behind a
// Reveal button, for comparing sizes that differ by factors of a thousand
// (qubit counts, key sizes). `items` are { key, label, value, note? };
// `marks` are extra ticks { value, label }. `onReveal(count)` fires after
// each reveal with how many are now shown.

export default function Ladder({ items, min = 1, max = null, marks = [], format = (v) => v.toLocaleString('en-GB'), onReveal = null, label = 'Comparison', unit = '' }) {
  const [shown, setShown] = useState(() => new Set(items.filter((it) => it.revealed).map((it) => it.key)))
  const top = max ?? Math.max(...items.map((it) => it.value), ...marks.map((m) => m.value))
  const lo = Math.log10(min)
  const hi = Math.log10(top)
  const width = (v) => `${Math.max(2, Math.min(100, ((Math.log10(Math.max(v, min)) - lo) / (hi - lo || 1)) * 100))}%`
  function reveal(key) {
    if (shown.has(key)) return
    const next = new Set(shown).add(key)
    setShown(next)
    onReveal?.(next.size, key)
  }
  return (
    <div className="qpc-ladder" role="group" aria-label={label}>
      {marks.length > 0 && (
        <div className="qpc-ladder-marks" aria-hidden="true">
          {marks.map((m) => (
            <span key={m.label} className="qpc-ladder-mark" style={{ left: width(m.value) }}>{m.label}</span>
          ))}
        </div>
      )}
      {items.map((it) => {
        const on = shown.has(it.key)
        return (
          <div key={it.key} className={`qpc-ladder-row${on ? ' is-shown' : ''}`}>
            <span className="qpc-ladder-label">{it.label}</span>
            <span className="qpc-ladder-track" aria-hidden="true">
              {on && <span className="qpc-ladder-bar" style={{ width: width(it.value) }} />}
            </span>
            {on ? (
              <span className="qpc-ladder-value">
                <b>{format(it.value)}{unit}</b>
                {it.note && <span className="qpc-ladder-note"> {it.note}</span>}
              </span>
            ) : (
              <button type="button" className="btn-secondary qpc-ladder-reveal" onClick={() => reveal(it.key)} aria-label={`Reveal ${it.label}`}>Reveal</button>
            )}
          </div>
        )
      })}
    </div>
  )
}
