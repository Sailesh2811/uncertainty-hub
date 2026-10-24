// The histogram for show_counts(): one figure per call, outcomes in label
// order with count and share. Drawn as a ruled list of thin bars rather than
// an SVG so it reads as text to a screen reader and wraps on a phone. Bars are
// --signal because they are measured outcomes, and thin, because cyan is
// rationed by area.

import './CountsChart.css'

const MAX_ROWS = 64

function CountsFigure({ title, counts, index }) {
  const entries = Object.entries(counts || {})
  const total = entries.reduce((s, [, v]) => s + (Number(v) || 0), 0)
  // Bitstrings sort as strings so 00, 01, 10, 11 stay in register order;
  // anything else falls back to the same order, which is stable.
  const sorted = entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  const shown = sorted.slice(0, MAX_ROWS)
  const hidden = sorted.length - shown.length
  const peak = Math.max(1, ...shown.map(([, v]) => Number(v) || 0))
  const label = title || (index > 0 ? `Counts ${index + 1}` : 'Counts')

  return (
    <figure className="compiler-counts">
      <figcaption className="compiler-counts-caption">
        <span>{label}</span>
        <span className="compiler-counts-total">{total.toLocaleString()} total</span>
      </figcaption>
      {entries.length === 0 ? (
        <p className="compiler-counts-empty">show_counts() was called with no outcomes.</p>
      ) : (
        <ul className="compiler-counts-list" aria-label={label}>
          {shown.map(([key, value]) => {
            const v = Number(value) || 0
            const share = total ? (v / total) * 100 : 0
            return (
              <li key={key} className="compiler-counts-row">
                <span className="compiler-counts-key">{key}</span>
                <span className="compiler-counts-track" aria-hidden="true">
                  <span className="compiler-counts-bar" style={{ width: `${(v / peak) * 100}%` }} />
                </span>
                <span className="compiler-counts-value">
                  {v.toLocaleString()} <span className="compiler-counts-share">{share.toFixed(1)}%</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {hidden > 0 && <p className="compiler-counts-more">+{hidden} more outcomes not shown.</p>}
    </figure>
  )
}

export default function CountsChart({ sets }) {
  if (!sets?.length) return null
  return (
    <div className="compiler-counts-set">
      {sets.map((set, i) => (
        <CountsFigure key={i} index={i} title={set.title} counts={set.counts} />
      ))}
    </div>
  )
}
