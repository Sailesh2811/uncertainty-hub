import './FilterChips.css'

/**
 * A row of toggle buttons that narrows a long page to one part of it
 * (2026-11-06: the course sections and labs on Learn, the project levels and
 * tools on Projects). One is always chosen; the first option is "All".
 * Buttons with aria-pressed rather than a radio group, because each is an
 * ordinary button and a screen reader announces which one is on.
 *
 * options: [{ key, label, count? }]
 */
export default function FilterChips({ label, options, value, onChange, className = '' }) {
  return (
    <div className={`filter-chips ${className}`.trim()} role="group" aria-label={label}>
      <span className="filter-chips-cap" aria-hidden="true">Show</span>
      {options.map((o) => {
        const on = o.key === value
        return (
          <button
            key={o.key}
            type="button"
            className={`filter-chip${on ? ' is-on' : ''}`}
            aria-pressed={on}
            onClick={() => onChange(o.key)}
          >
            {o.label}
            {typeof o.count === 'number' && <span className="filter-chip-count">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
