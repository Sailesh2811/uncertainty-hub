// Measurement counts as two bars. These are measured outcomes, so they take
// --signal, the one colour the site keeps for a measured state.

// `rows` ([{ key, n }], chapters 4 and 5, one per pattern) replaces the
// zeros/ones pair when given.
export default function Counts({ zeros = 0, ones = 0, rows: given, label = 'Results' }) {
  const rows = given ?? [
    { key: '0', n: zeros },
    { key: '1', n: ones },
  ]
  const total = rows.reduce((s, r) => s + r.n, 0)
  if (total === 0) {
    return (
      <div className="qpc-counts is-empty" aria-label={`${label}: nothing measured yet`}>
        <span>No measurements yet</span>
      </div>
    )
  }
  const said = given
    ? rows.map((r) => `${r.n} of ${r.key}`).join(', ')
    : `${zeros} zeros and ${ones} ones`
  return (
    <div className="qpc-counts" role="img" aria-label={`${label}: ${said} out of ${total}`}>
      {rows.map((r) => (
        <div key={r.key} className="qpc-count-row">
          <span className="qpc-count-key">{r.key}</span>
          <span className="qpc-count-bar">
            <span className="qpc-count-fill" style={{ width: `${(r.n / total) * 100}%` }} />
          </span>
          <span className="qpc-count-n">{r.n}</span>
        </div>
      ))}
    </div>
  )
}

/** The answer of one measurement, shown large. `n` counts measurements so
    a repeat of the same answer still replays the reveal. */
export function Outcome({ value, n = 0 }) {
  return (
    <div className="qpc-outcome" aria-live="polite">
      {value === null ? (
        <span className="qpc-outcome-empty">?</span>
      ) : (
        <span key={n} className="qpc-outcome-value">
          <span className="sr-only">Measured </span>
          {value}
        </span>
      )}
    </div>
  )
}
